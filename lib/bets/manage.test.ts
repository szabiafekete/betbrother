import { beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import type { AnyDb } from "@/db/client";
import { betLegs, bets, events, modelPredictions } from "@/db/schema";
import { testDb } from "@/test/pglite";
import { countOpenBets, deleteBet, listBets, manualSettle, modelCheckRows, settledProfit } from "./manage";
import { insertBet } from "./repo";

let db: AnyDb;
const now = new Date("2026-12-06T10:00:00Z");
const leg = { eventId: "g1", market: "h2h" as const, selection: "Utah Jazz", point: null, oddsDecimal: 1.6, fairProbAtBet: 0.6, evAtBet: -0.04 };

beforeEach(async () => {
  db = await testDb();
  await db.insert(events).values([
    { id: "g1", homeTeam: "Utah Jazz", awayTeam: "Milwaukee Bucks", commenceTime: new Date("2026-12-03T02:00:00Z") },
    { id: "g2", homeTeam: "Denver Nuggets", awayTeam: "Sacramento Kings", commenceTime: new Date("2026-12-02T02:00:00Z"), completed: true, homeScore: 120, awayScore: 101 },
    { id: "g3", homeTeam: "Houston Rockets", awayTeam: "Phoenix Suns", commenceTime: new Date("2026-12-02T01:00:00Z"), completed: true, homeScore: 99, awayScore: 104 },
  ]);
});

describe("listBets", () => {
  it("returns open bets first, newest first, with leg labels and game names", async () => {
    const a = await insertBet(db, { stake: 1000, strategy: "value", note: null, legs: [leg] });
    const b = await insertBet(db, { stake: 500, strategy: "totals", note: "késő", legs: [{ ...leg, eventId: "g2", market: "totals", selection: "Over", point: 221.5, oddsDecimal: 1.9 }] });
    await manualSettle(db, b, "won", now);
    const list = await listBets(db, now);
    expect(list.map((x) => x.id)).toEqual([a, b]);
    expect(list[1].legs[0]).toMatchObject({ label: "Több mint 221,5", team: null, game: "Denver Nuggets – Sacramento Kings", odds: 1.9 });
    expect(list[0].legs[0].team).toBe("Utah Jazz");
    expect(list[0].overdue).toBe(true);
  });
});

describe("manualSettle", () => {
  it.each([
    ["won", 600],
    ["lost", -1000],
    ["push", 0],
    ["void", 0],
  ] as const)("records %s with profit %i", async (status, profit) => {
    const id = await insertBet(db, { stake: 1000, strategy: "value", note: null, legs: [leg] });
    await manualSettle(db, id, status, now);
    const [row] = await db.select().from(bets).where(eq(bets.id, id));
    expect(row).toMatchObject({ status, profit, settledAt: now });
  });
});

describe("manualSettle on settled bets", () => {
  it("can reopen a settled bet", async () => {
    const id = await insertBet(db, { stake: 1000, strategy: "value", note: null, legs: [leg] });
    await manualSettle(db, id, "won", now);
    await manualSettle(db, id, "pending", now);
    const [row] = await db.select().from(bets).where(eq(bets.id, id));
    expect(row).toMatchObject({ status: "pending", profit: null, settledAt: null });
  });

  it("pays a won accumulator without its pushed legs", async () => {
    const id = await insertBet(db, {
      stake: 1000, strategy: "manual", note: null,
      legs: [leg, { ...leg, eventId: "g2", selection: "Denver Nuggets", oddsDecimal: 2 }],
    });
    await db.update(betLegs).set({ result: "push" }).where(eq(betLegs.eventId, "g2"));
    await manualSettle(db, id, "won", now);
    const [row] = await db.select().from(bets).where(eq(bets.id, id));
    expect(row.profit).toBe(600);
  });
});

describe("settledProfit", () => {
  it("sums the profit of settled bets", async () => {
    const a = await insertBet(db, { stake: 1000, strategy: "value", note: null, legs: [leg] });
    const b = await insertBet(db, { stake: 500, strategy: "value", note: null, legs: [leg] });
    await insertBet(db, { stake: 700, strategy: "value", note: null, legs: [leg] });
    await manualSettle(db, a, "won", now);
    await manualSettle(db, b, "lost", now);
    expect(await settledProfit(db)).toBe(100);
  });
});

describe("countOpenBets", () => {
  it("counts pending bets", async () => {
    const a = await insertBet(db, { stake: 1000, strategy: "value", note: null, legs: [leg] });
    await insertBet(db, { stake: 500, strategy: "value", note: null, legs: [leg] });
    await manualSettle(db, a, "won", now);
    expect(await countOpenBets(db)).toBe(1);
  });
});

describe("listBets closing age", () => {
  it("exposes how long before tip-off the closing price was seen", async () => {
    const id = await insertBet(db, { stake: 1000, strategy: "value", note: null, legs: [leg] });
    await db.update(betLegs).set({ closingMinutesBefore: 35 }).where(eq(betLegs.betId, id));
    const [b] = await listBets(db, now);
    expect(b.legs[0].closingMinutesBefore).toBe(35);
  });
});

describe("deleteBet", () => {
  it("removes the bet and its legs", async () => {
    const id = await insertBet(db, { stake: 1000, strategy: "value", note: null, legs: [leg] });
    await deleteBet(db, id);
    expect(await db.select().from(bets)).toHaveLength(0);
    expect(await db.select().from(betLegs)).toHaveLength(0);
  });
});

describe("modelCheckRows", () => {
  it("pairs stored predictions with finished games", async () => {
    await db.insert(modelPredictions).values([
      { eventId: "g2", computedAt: now, homeWinProb: 0.8, expectedMargin: 9, expectedTotal: 225 },
      { eventId: "g3", computedAt: now, homeWinProb: 0.6, expectedMargin: 3, expectedTotal: 220 },
      { eventId: "g1", computedAt: now, homeWinProb: 0.5, expectedMargin: 0, expectedTotal: 220 },
    ]);
    const rows = await modelCheckRows(db);
    expect(rows.sort((x, y) => x.prob - y.prob)).toEqual([{ prob: 0.6, won: false }, { prob: 0.8, won: true }]);
  });
});
