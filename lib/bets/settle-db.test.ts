import { beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import type { AnyDb } from "@/db/client";
import { betLegs, bets, events, oddsSnapshots } from "@/db/schema";
import { testDb } from "@/test/pglite";
import { insertBet } from "./repo";
import { settlePending } from "./settle";

let db: AnyDb;
const now = new Date("2026-12-06T10:00:00Z");

beforeEach(async () => {
  db = await testDb();
  await db.insert(events).values([
    { id: "done", homeTeam: "Detroit Pistons", awayTeam: "Boston Celtics", commenceTime: new Date("2026-12-06T00:40:00Z"), completed: true, homeScore: 110, awayScore: 100 },
    { id: "open", homeTeam: "Utah Jazz", awayTeam: "Milwaukee Bucks", commenceTime: new Date("2026-12-06T22:00:00Z") },
    { id: "done2", homeTeam: "Denver Nuggets", awayTeam: "Sacramento Kings", commenceTime: new Date("2026-12-06T02:00:00Z"), completed: true, homeScore: 120, awayScore: 101 },
  ]);
  const seen = new Date("2026-12-06T00:20:00Z");
  await db.insert(oddsSnapshots).values([
    { eventId: "done", fetchedAt: new Date("2026-12-05T20:00:00Z"), lastSeenAt: seen, bookmaker: "tippmix", market: "h2h", outcome: "Detroit Pistons", point: null, priceDecimal: 2.4 },
    { eventId: "done", fetchedAt: new Date("2026-12-05T20:00:00Z"), lastSeenAt: seen, bookmaker: "tippmix", market: "h2h", outcome: "Boston Celtics", point: null, priceDecimal: 1.5 },
  ]);
});

describe("settlePending", () => {
  it("settles a won single with closing odds and CLV", async () => {
    const id = await insertBet(db, {
      stake: 1000, strategy: "value", note: null,
      legs: [{ eventId: "done", market: "h2h", selection: "Detroit Pistons", point: null, oddsDecimal: 2.5, fairProbAtBet: 0.45, evAtBet: 0.125 }],
    });
    expect(await settlePending(db, now)).toEqual({ settled: 1 });
    const [bet] = await db.select().from(bets).where(eq(bets.id, id));
    expect(bet).toMatchObject({ status: "won", profit: 1500, settledAt: now });
    const [leg] = await db.select().from(betLegs).where(eq(betLegs.betId, id));
    expect(leg.result).toBe("won");
    expect(leg.closingOddsDecimal).toBe(2.4);
    expect(leg.closingFairProb).toBeCloseTo((1 / 2.4) / (1 / 2.4 + 1 / 1.5), 10);
    expect(leg.clv).toBeCloseTo(2.5 * leg.closingFairProb! - 1, 10);
    expect(leg.closingMinutesBefore).toBe(20);
  });

  it("leaves a bet on an unfinished game pending", async () => {
    const id = await insertBet(db, {
      stake: 1000, strategy: "flat", note: null,
      legs: [{ eventId: "open", market: "h2h", selection: "Utah Jazz", point: null, oddsDecimal: 1.6, fairProbAtBet: 0.6, evAtBet: -0.04 }],
    });
    expect(await settlePending(db, now)).toEqual({ settled: 0 });
    const [bet] = await db.select().from(bets).where(eq(bets.id, id));
    expect(bet.status).toBe("pending");
  });

  it("settles a typed-in handicap leg without CLV", async () => {
    const id = await insertBet(db, {
      stake: 2000, strategy: "handicap", note: null,
      legs: [{ eventId: "done", market: "spreads", selection: "Boston Celtics", point: 8.5, oddsDecimal: 1.9, fairProbAtBet: 0.5, evAtBet: -0.05 }],
    });
    await settlePending(db, now);
    const [bet] = await db.select().from(bets).where(eq(bets.id, id));
    expect(bet).toMatchObject({ status: "lost", profit: -2000 });
    const [leg] = await db.select().from(betLegs).where(eq(betLegs.betId, id));
    expect(leg.clv).toBeNull();
  });

  it("keeps settling other bets when one leg cannot be graded", async () => {
    const bad = await insertBet(db, {
      stake: 1000, strategy: "manual", note: null,
      legs: [{ eventId: "done", market: "h2h", selection: "Miami Heat", point: null, oddsDecimal: 2, fairProbAtBet: null, evAtBet: null }],
    });
    const good = await insertBet(db, {
      stake: 1000, strategy: "value", note: null,
      legs: [{ eventId: "done2", market: "h2h", selection: "Denver Nuggets", point: null, oddsDecimal: 1.5, fairProbAtBet: 0.7, evAtBet: 0.05 }],
    });
    expect(await settlePending(db, now)).toEqual({ settled: 1 });
    const rows = await db.select().from(bets);
    expect(rows.find((b) => b.id === good)?.status).toBe("won");
    expect(rows.find((b) => b.id === bad)?.status).toBe("pending");
  });

  it("grades the other legs of an accumulator that already lost", async () => {
    const id = await insertBet(db, {
      stake: 1000, strategy: "manual", note: null,
      legs: [
        { eventId: "done", market: "h2h", selection: "Boston Celtics", point: null, oddsDecimal: 1.4, fairProbAtBet: null, evAtBet: null },
        { eventId: "open", market: "h2h", selection: "Utah Jazz", point: null, oddsDecimal: 1.6, fairProbAtBet: null, evAtBet: null },
      ],
    });
    await settlePending(db, now);
    await db.update(events).set({ completed: true, homeScore: 100, awayScore: 90 }).where(eq(events.id, "open"));
    await settlePending(db, now);
    const legs = await db.select().from(betLegs).where(eq(betLegs.betId, id));
    expect(legs.find((l) => l.eventId === "open")?.result).toBe("won");
    const [bet] = await db.select().from(bets).where(eq(bets.id, id));
    expect(bet.status).toBe("lost");
  });

  it("stores total odds of an accumulator", async () => {
    const id = await insertBet(db, {
      stake: 1000, strategy: "manual", note: "próba",
      legs: [
        { eventId: "done", market: "h2h", selection: "Detroit Pistons", point: null, oddsDecimal: 2.5, fairProbAtBet: null, evAtBet: null },
        { eventId: "open", market: "h2h", selection: "Utah Jazz", point: null, oddsDecimal: 1.6, fairProbAtBet: null, evAtBet: null },
      ],
    });
    const [bet] = await db.select().from(bets).where(eq(bets.id, id));
    expect(bet.totalOdds).toBe(4);
    await settlePending(db, now);
    const [after] = await db.select().from(bets).where(eq(bets.id, id));
    expect(after.status).toBe("pending");
    const legs = await db.select().from(betLegs).where(eq(betLegs.betId, id));
    expect(legs.find((l) => l.eventId === "done")?.result).toBe("won");
  });
});
