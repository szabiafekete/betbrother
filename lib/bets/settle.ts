import { devig } from "@/lib/math/odds";
import type { AnyDb } from "@/db/client";
import type { BetStatus, Market } from "@/db/schema";
import type { OddsRow } from "@/lib/propline/types";
import { loadGradableLegs, loadPendingBets, tippmixH2hSnapshots, updateBetResult, updateLegResult } from "./repo";

export type LegResult = "won" | "lost" | "push";
type ScoredGame = { homeTeam: string; awayTeam: string; homeScore: number; awayScore: number };

const OVERDUE_MS = 48 * 60 * 60_000;

/** Grade one leg from the final score (overtime included). */
export function settleLeg(leg: { market: Market; selection: string; point: number | null }, g: ScoredGame): LegResult {
  const grade = (diff: number): LegResult => (diff > 0 ? "won" : diff < 0 ? "lost" : "push");
  if (leg.market === "totals") {
    const total = g.homeScore + g.awayScore;
    const line = leg.point ?? 0;
    if (leg.selection === "Over") return grade(total - line);
    if (leg.selection === "Under") return grade(line - total);
    throw new Error(`Unknown totals selection: ${leg.selection}`);
  }
  let own: number;
  let other: number;
  if (leg.selection === g.homeTeam) [own, other] = [g.homeScore, g.awayScore];
  else if (leg.selection === g.awayTeam) [own, other] = [g.awayScore, g.homeScore];
  else throw new Error(`${leg.selection} is not in this game`);
  return grade(own + (leg.market === "spreads" ? (leg.point ?? 0) : 0) - other);
}

/** Combine leg results. Pushed and void legs count at odds 1.00; a lost leg loses the bet. */
export function settleBet(legs: { result: BetStatus; odds: number }[], stake: number): { status: BetStatus; profit: number | null } {
  if (legs.some((l) => l.result === "lost")) return { status: "lost", profit: -stake };
  if (legs.some((l) => l.result === "pending")) return { status: "pending", profit: null };
  const winning = legs.filter((l) => l.result === "won");
  if (winning.length === 0) return { status: "push", profit: 0 };
  const odds = winning.reduce((acc, l) => acc * l.odds, 1);
  return { status: "won", profit: Math.round(stake * odds - stake) };
}

/**
 * Closing Tippmix moneyline for one game: the last price of each side fetched before tip-off,
 * with the margin removed proportionally. Returns null unless both sides have a price.
 */
export function closingLine(
  rows: (OddsRow & { fetchedAt: Date; lastSeenAt: Date })[],
  commence: Date,
  selection: string,
): { odds: number; fairProb: number; minutesBefore: number } | null {
  const latest = new Map<string, OddsRow & { fetchedAt: Date; lastSeenAt: Date }>();
  for (const r of rows) {
    if (r.bookmaker !== "tippmix" || r.market !== "h2h" || r.fetchedAt > commence) continue;
    const prev = latest.get(r.outcome);
    if (!prev || r.fetchedAt > prev.fetchedAt) latest.set(r.outcome, r);
  }
  const mine = latest.get(selection);
  const other = [...latest.values()].find((r) => r.outcome !== selection);
  if (!mine || !other) return null;
  const [fairProb] = devig([mine.priceDecimal, other.priceDecimal], "proportional");
  const lastSeen = Math.min(commence.getTime(), Math.max(mine.lastSeenAt.getTime(), other.lastSeenAt.getTime()));
  return { odds: mine.priceDecimal, fairProb, minutesBefore: Math.round((commence.getTime() - lastSeen) / 60_000) };
}

export function clv(betOdds: number, closingFairProb: number): number {
  return betOdds * closingFairProb - 1;
}

/** More than 48 hours after tip-off; the caller checks the game is still not completed. */
export function isOverdue(commence: Date, now: Date): boolean {
  return now.getTime() - commence.getTime() > OVERDUE_MS;
}

/**
 * Grade every pending leg whose game is final (in any bet, so an accumulator that already
 * lost still gets its other legs graded), then close bets that are decided. One bad leg or
 * bet is logged and skipped; it never stops the rest.
 */
export async function settlePending(db: AnyDb, now: Date): Promise<{ settled: number }> {
  for (const leg of await loadGradableLegs(db)) {
    const e = leg.event;
    try {
      const result = settleLeg(leg, { homeTeam: e.homeTeam, awayTeam: e.awayTeam, homeScore: e.homeScore as number, awayScore: e.awayScore as number });
      const closing = leg.market === "h2h" ? closingLine(await tippmixH2hSnapshots(db, e.id), e.commenceTime, leg.selection) : null;
      await updateLegResult(db, leg.id, {
        result,
        closingOddsDecimal: closing?.odds ?? null,
        closingFairProb: closing?.fairProb ?? null,
        closingMinutesBefore: closing?.minutesBefore ?? null,
        clv: closing ? clv(leg.oddsDecimal, closing.fairProb) : null,
      });
    } catch (err) {
      console.error(`cannot grade leg ${leg.id}`, err);
    }
  }

  let settled = 0;
  for (const bet of await loadPendingBets(db)) {
    try {
      const outcome = settleBet(bet.legs.map((l) => ({ result: l.result, odds: l.oddsDecimal })), bet.stake);
      if (outcome.status !== "pending") {
        await updateBetResult(db, bet.id, { status: outcome.status, profit: outcome.profit, settledAt: now });
        settled++;
      }
    } catch (err) {
      console.error(`cannot settle bet ${bet.id}`, err);
    }
  }
  return { settled };
}
