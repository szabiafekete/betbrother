import { and, asc, eq, gt, gte, inArray } from "drizzle-orm";
import type { AnyDb } from "@/db/client";
import { betLegs, events, modelPredictions, oddsSnapshots } from "@/db/schema";
import type { EventRow } from "@/lib/propline/types";

export type PredictionRow = { eventId: string; homeWinProb: number; expectedMargin: number; expectedTotal: number };
export type PricePoint = { outcome: string; price: number; at: string };

export async function loadEventsSince(db: AnyDb, since: Date): Promise<EventRow[]> {
  const rows = await db.select().from(events).where(gte(events.commenceTime, since)).orderBy(asc(events.commenceTime));
  return rows.map(({ id, homeTeam, awayTeam, commenceTime, completed, homeScore, awayScore }) => ({
    id, homeTeam, awayTeam, commenceTime, completed, homeScore, awayScore,
  }));
}

/** Upsert the model's numbers for games that have not started; after tip-off they stay frozen. */
export async function savePredictions(db: AnyDb, rows: PredictionRow[], now: Date): Promise<void> {
  if (rows.length === 0) return;
  const open = await db
    .select({ id: events.id })
    .from(events)
    .where(and(inArray(events.id, rows.map((r) => r.eventId)), gt(events.commenceTime, now)));
  const allowed = new Set(open.map((r) => r.id));
  for (const r of rows) {
    if (!allowed.has(r.eventId)) continue;
    await db
      .insert(modelPredictions)
      .values({ ...r, computedAt: now })
      .onConflictDoUpdate({
        target: modelPredictions.eventId,
        set: { homeWinProb: r.homeWinProb, expectedMargin: r.expectedMargin, expectedTotal: r.expectedTotal, computedAt: now },
      });
  }
}

/** "eventId|team" for every logged moneyline leg on these games. */
export async function loggedKeys(db: AnyDb, eventIds: string[]): Promise<Set<string>> {
  if (eventIds.length === 0) return new Set();
  const rows = await db
    .select({ eventId: betLegs.eventId, selection: betLegs.selection })
    .from(betLegs)
    .where(and(inArray(betLegs.eventId, eventIds), eq(betLegs.market, "h2h")));
  return new Set(rows.map((r) => `${r.eventId}|${r.selection}`));
}

/** Tippmix moneyline price changes per game, oldest first. */
export async function tippmixHistory(db: AnyDb, eventIds: string[]): Promise<Record<string, PricePoint[]>> {
  const out: Record<string, PricePoint[]> = Object.fromEntries(eventIds.map((id) => [id, []]));
  if (eventIds.length === 0) return out;
  const rows = await db
    .select()
    .from(oddsSnapshots)
    .where(and(inArray(oddsSnapshots.eventId, eventIds), eq(oddsSnapshots.bookmaker, "tippmix"), eq(oddsSnapshots.market, "h2h")))
    .orderBy(asc(oddsSnapshots.fetchedAt), asc(oddsSnapshots.outcome));
  for (const r of rows) out[r.eventId].push({ outcome: r.outcome, price: r.priceDecimal, at: r.fetchedAt.toISOString() });
  return out;
}
