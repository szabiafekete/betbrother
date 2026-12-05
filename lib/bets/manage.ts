import { and, desc, eq, inArray } from "drizzle-orm";
import type { AnyDb } from "@/db/client";
import { betLegs, bets, events, modelPredictions, type BetStatus } from "@/db/schema";
import { legLabel } from "./labels";
import { isOverdue } from "./settle";
import type { BetSummary } from "./stats";

export type LegView = {
  label: string;
  game: string;
  odds: number;
  result: BetStatus;
  clv: number | null;
  fairProbAtBet: number | null;
  commenceIso: string;
};

export type BetView = Omit<BetSummary, "legs"> & { createdAt: Date; note: string | null; overdue: boolean; legs: LegView[] };

/** All bets with their legs: open ones first, then by newest. */
export async function listBets(db: AnyDb, now: Date): Promise<BetView[]> {
  const rows = await db.select().from(bets).orderBy(desc(bets.createdAt), desc(bets.id));
  if (rows.length === 0) return [];
  const legs = await db
    .select({ leg: betLegs, event: events })
    .from(betLegs)
    .innerJoin(events, eq(betLegs.eventId, events.id))
    .where(inArray(betLegs.betId, rows.map((b) => b.id)));

  const views: BetView[] = rows.map((b) => {
    const mine = legs.filter((l) => l.leg.betId === b.id);
    return {
      id: b.id,
      createdAt: b.createdAt,
      stake: b.stake,
      totalOdds: b.totalOdds,
      strategy: b.strategy,
      status: b.status,
      profit: b.profit,
      settledAt: b.settledAt,
      note: b.note,
      overdue: b.status === "pending" && mine.some((l) => !l.event.completed && isOverdue(l.event.commenceTime, now)),
      legs: mine.map(({ leg, event }) => ({
        label: legLabel(leg),
        game: `${event.homeTeam} – ${event.awayTeam}`,
        odds: leg.oddsDecimal,
        result: leg.result,
        clv: leg.clv,
        fairProbAtBet: leg.fairProbAtBet,
        commenceIso: event.commenceTime.toISOString(),
      })),
    };
  });
  return [...views.filter((v) => v.status === "pending"), ...views.filter((v) => v.status !== "pending")];
}

/** Settle by hand: won pays stake × total odds, push and void return the stake. */
export async function manualSettle(db: AnyDb, id: number, status: Exclude<BetStatus, "pending">, now: Date): Promise<void> {
  const [bet] = await db.select().from(bets).where(eq(bets.id, id));
  if (!bet) return;
  const profit = status === "won" ? Math.round(bet.stake * bet.totalOdds - bet.stake) : status === "lost" ? -bet.stake : 0;
  await db.update(bets).set({ status, profit, settledAt: now }).where(eq(bets.id, id));
}

export async function deleteBet(db: AnyDb, id: number): Promise<void> {
  await db.delete(bets).where(eq(bets.id, id));
}

/** Home-win prediction vs result for every finished game the model priced before tip-off. */
export async function modelCheckRows(db: AnyDb): Promise<{ prob: number; won: boolean }[]> {
  const rows = await db
    .select({ prob: modelPredictions.homeWinProb, hs: events.homeScore, as: events.awayScore })
    .from(modelPredictions)
    .innerJoin(events, eq(modelPredictions.eventId, events.id))
    .where(and(eq(events.completed, true)));
  return rows.filter((r) => r.hs !== null && r.as !== null).map((r) => ({ prob: r.prob, won: (r.hs as number) > (r.as as number) }));
}
