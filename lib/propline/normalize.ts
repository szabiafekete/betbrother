import { americanToDecimal } from "@/lib/math/odds";
import type { ApiEvent, ApiMarket, ApiScore, EventRow, Market, OddsRow } from "./types";

const MARKETS: readonly Market[] = ["h2h", "spreads", "totals"];
const FULL_GAME = new Set([null, undefined, "", "all", "full", "game"]);

const round3 = (n: number) => Math.round(n * 1000) / 1000;

function isUsableMarket(m: ApiMarket): m is ApiMarket & { key: Market } {
  return (
    (MARKETS as readonly string[]).includes(m.key) &&
    FULL_GAME.has(m.period) &&
    (m.line_type ?? "main") === "main" &&
    !m.team &&
    !m.suspended_at
  );
}

/** API events → event rows and decimal odds rows (main full-game lines only). */
export function normalizeOdds(payload: ApiEvent[]): { events: EventRow[]; odds: OddsRow[] } {
  const events: EventRow[] = [];
  const odds: OddsRow[] = [];
  for (const ev of payload) {
    events.push({
      id: ev.id,
      homeTeam: ev.home_team,
      awayTeam: ev.away_team,
      commenceTime: new Date(ev.commence_time),
      completed: false,
      homeScore: null,
      awayScore: null,
    });
    for (const book of ev.bookmakers ?? []) {
      for (const m of book.markets ?? []) {
        if (!isUsableMarket(m)) continue;
        for (const o of m.outcomes) {
          if (typeof o.price !== "number" || o.price === 0) continue;
          odds.push({
            eventId: ev.id,
            bookmaker: book.key,
            market: m.key,
            outcome: o.name,
            point: typeof o.point === "number" ? o.point : null,
            priceDecimal: round3(americanToDecimal(o.price)),
          });
        }
      }
    }
  }
  return { events, odds };
}

export function normalizeScores(payload: ApiScore[]): EventRow[] {
  return payload.map((s) => {
    const completed = s.status === "final" && typeof s.home_score === "number" && typeof s.away_score === "number";
    return {
      id: s.id,
      homeTeam: s.home_team,
      awayTeam: s.away_team,
      commenceTime: new Date(s.commence_time),
      completed,
      homeScore: completed ? s.home_score : null,
      awayScore: completed ? s.away_score : null,
    };
  });
}

export const oddsKey = (r: Pick<OddsRow, "eventId" | "bookmaker" | "market" | "outcome" | "point">) =>
  `${r.eventId}|${r.bookmaker}|${r.market}|${r.outcome}|${r.point ?? ""}`;

/** Rows in `next` that are new or whose price differs from `prev`. */
export function changedRows(prev: OddsRow[], next: OddsRow[]): OddsRow[] {
  const before = new Map(prev.map((r) => [oddsKey(r), r.priceDecimal]));
  return next.filter((r) => before.get(oddsKey(r)) !== r.priceDecimal);
}
