import { beforeEach, describe, expect, it } from "vitest";
import type { AnyDb } from "@/db/client";
import { events, modelPredictions, oddsSnapshots } from "@/db/schema";
import { insertBet } from "@/lib/bets/repo";
import { testDb } from "@/test/pglite";
import { loadEventsSince, loggedKeys, savePredictions, tippmixHistory } from "./store";

let db: AnyDb;
const now = new Date("2026-12-05T21:00:00Z");

beforeEach(async () => {
  db = await testDb();
  await db.insert(events).values([
    { id: "old", homeTeam: "A", awayTeam: "B", commenceTime: new Date("2026-09-01T00:00:00Z"), completed: true, homeScore: 100, awayScore: 90 },
    { id: "past", homeTeam: "A", awayTeam: "C", commenceTime: new Date("2026-12-01T00:00:00Z"), completed: true, homeScore: 101, awayScore: 99 },
    { id: "next", homeTeam: "Detroit Pistons", awayTeam: "Boston Celtics", commenceTime: new Date("2026-12-06T00:40:00Z") },
  ]);
});

describe("slate store", () => {
  it("loads events since a date", async () => {
    expect((await loadEventsSince(db, new Date("2026-11-01T00:00:00Z"))).map((e) => e.id).sort()).toEqual(["next", "past"]);
  });

  it("stores predictions for games not started and overwrites them", async () => {
    await savePredictions(db, [{ eventId: "next", homeWinProb: 0.4, expectedMargin: -3, expectedTotal: 220 }], now);
    await savePredictions(db, [{ eventId: "next", homeWinProb: 0.42, expectedMargin: -2.4, expectedTotal: 221 }], now);
    const rows = await db.select().from(modelPredictions);
    expect(rows).toHaveLength(1);
    expect(rows[0].homeWinProb).toBe(0.42);
  });

  it("never overwrites a prediction after tip-off", async () => {
    await savePredictions(db, [{ eventId: "next", homeWinProb: 0.4, expectedMargin: -3, expectedTotal: 220 }], now);
    await savePredictions(db, [{ eventId: "next", homeWinProb: 0.9, expectedMargin: 9, expectedTotal: 230 }], new Date("2026-12-06T01:00:00Z"));
    const [row] = await db.select().from(modelPredictions);
    expect(row.homeWinProb).toBe(0.4);
  });

  it("lists logged moneyline selections", async () => {
    await insertBet(db, { stake: 1000, strategy: "value", note: null, legs: [{ eventId: "next", market: "h2h", selection: "Detroit Pistons", point: null, oddsDecimal: 2.48, fairProbAtBet: 0.4, evAtBet: -0.01 }] });
    await insertBet(db, { stake: 1000, strategy: "totals", note: null, legs: [{ eventId: "next", market: "totals", selection: "Over", point: 221.5, oddsDecimal: 1.9, fairProbAtBet: 0.5, evAtBet: -0.05 }] });
    expect([...(await loggedKeys(db, ["next"]))]).toEqual(["next|Detroit Pistons"]);
  });

  it("returns Tippmix price history per game, oldest first", async () => {
    const seen = new Date("2026-12-05T20:00:00Z");
    await db.insert(oddsSnapshots).values([
      { eventId: "next", fetchedAt: new Date("2026-12-05T18:00:00Z"), lastSeenAt: seen, bookmaker: "tippmix", market: "h2h", outcome: "Detroit Pistons", point: null, priceDecimal: 2.5 },
      { eventId: "next", fetchedAt: new Date("2026-12-05T20:00:00Z"), lastSeenAt: seen, bookmaker: "tippmix", market: "h2h", outcome: "Detroit Pistons", point: null, priceDecimal: 2.48 },
      { eventId: "next", fetchedAt: new Date("2026-12-05T18:00:00Z"), lastSeenAt: seen, bookmaker: "tippmix", market: "h2h", outcome: "Boston Celtics", point: null, priceDecimal: 1.4 },
    ]);
    const h = await tippmixHistory(db, ["next"]);
    expect(h.next.map((p) => [p.outcome, p.price])).toEqual([["Boston Celtics", 1.4], ["Detroit Pistons", 2.5], ["Detroit Pistons", 2.48]]);
    expect(h.next[0].at).toBe("2026-12-05T18:00:00.000Z");
  });
});
