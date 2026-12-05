import { and, eq, inArray, isNotNull } from "drizzle-orm";
import type { AnyDb } from "@/db/client";
import { betLegs, bets, events, oddsSnapshots, type BetStatus, type Market, type Strategy } from "@/db/schema";

export type NewLeg = {
  eventId: string;
  market: Market;
  selection: string;
  point: number | null;
  oddsDecimal: number;
  fairProbAtBet: number | null;
  evAtBet: number | null;
};
export type NewBet = { stake: number; strategy: Strategy; note: string | null; legs: NewLeg[] };

/** Insert a bet and its legs. neon-http has no transactions, so a failed leg insert removes the bet. */
export async function insertBet(db: AnyDb, bet: NewBet): Promise<number> {
  const totalOdds = Math.round(bet.legs.reduce((acc, l) => acc * l.oddsDecimal, 1) * 1000) / 1000;
  const [row] = await db
    .insert(bets)
    .values({ stake: bet.stake, totalOdds, strategy: bet.strategy, note: bet.note })
    .returning({ id: bets.id });
  try {
    await db.insert(betLegs).values(bet.legs.map((l) => ({ ...l, betId: row.id })));
  } catch (err) {
    await db.delete(bets).where(eq(bets.id, row.id));
    throw err;
  }
  return row.id;
}

export async function loadPendingBets(db: AnyDb) {
  const open = await db.select().from(bets).where(eq(bets.status, "pending"));
  if (open.length === 0) return [];
  const legs = await db
    .select({ leg: betLegs, event: events })
    .from(betLegs)
    .innerJoin(events, eq(betLegs.eventId, events.id))
    .where(inArray(betLegs.betId, open.map((b) => b.id)));
  return open.map((b) => ({
    ...b,
    legs: legs.filter((l) => l.leg.betId === b.id).map((l) => ({ ...l.leg, event: l.event })),
  }));
}

/** Pending legs (in any bet) whose game has a final score. */
export async function loadGradableLegs(db: AnyDb) {
  const rows = await db
    .select({ leg: betLegs, event: events })
    .from(betLegs)
    .innerJoin(events, eq(betLegs.eventId, events.id))
    .where(and(eq(betLegs.result, "pending"), eq(events.completed, true), isNotNull(events.homeScore), isNotNull(events.awayScore)));
  return rows.map((r) => ({ ...r.leg, event: r.event }));
}

export async function tippmixH2hSnapshots(db: AnyDb, eventId: string) {
  return db
    .select()
    .from(oddsSnapshots)
    .where(and(eq(oddsSnapshots.eventId, eventId), eq(oddsSnapshots.bookmaker, "tippmix"), eq(oddsSnapshots.market, "h2h")));
}

export async function updateLegResult(
  db: AnyDb,
  legId: number,
  v: { result: BetStatus; closingOddsDecimal: number | null; closingFairProb: number | null; closingMinutesBefore: number | null; clv: number | null },
) {
  await db.update(betLegs).set(v).where(eq(betLegs.id, legId));
}

export async function updateBetResult(db: AnyDb, betId: number, v: { status: BetStatus; profit: number | null; settledAt: Date }) {
  await db.update(bets).set(v).where(eq(bets.id, betId));
}
