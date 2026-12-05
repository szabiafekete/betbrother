import { beforeEach, describe, expect, it } from "vitest";
import { count } from "drizzle-orm";
import type { AnyDb } from "@/db/client";
import { oddsSnapshots } from "@/db/schema";
import { testDb } from "@/test/pglite";
import { DrizzleProplineRepo } from "./repo";
import type { EventRow, OddsRow } from "./types";

const t0 = new Date("2026-12-05T20:00:00Z");
const t1 = new Date("2026-12-05T20:20:00Z");
const ev: EventRow = { id: "e1", homeTeam: "Detroit Pistons", awayTeam: "Boston Celtics", commenceTime: new Date("2026-12-06T00:40:00Z"), completed: false, homeScore: null, awayScore: null };
const home: OddsRow = { eventId: "e1", bookmaker: "tippmix", market: "h2h", outcome: "Detroit Pistons", point: null, priceDecimal: 2.48 };
const away: OddsRow = { ...home, outcome: "Boston Celtics", priceDecimal: 1.41 };
const total: OddsRow = { ...home, bookmaker: "pinnacle", market: "totals", outcome: "Over", point: 221.5, priceDecimal: 1.909 };

let db: AnyDb;
let repo: DrizzleProplineRepo;
const success = (at: Date) => repo.logCall({ endpoint: "odds", calledAt: at, httpStatus: 200, dailyUsed: 1, dailyRemaining: 999, error: null });

beforeEach(async () => {
  db = await testDb();
  repo = new DrizzleProplineRepo(db);
});

describe("DrizzleProplineRepo", () => {
  it("logs calls and finds the last one and the last success", async () => {
    await success(t0);
    await repo.logCall({ endpoint: "odds", calledAt: t1, httpStatus: 429, dailyUsed: 2, dailyRemaining: 998, error: "slow down" });
    expect((await repo.lastCall("odds"))?.httpStatus).toBe(429);
    expect(await repo.lastSuccessAt("odds")).toEqual(t0);
    expect(await repo.lastCall("scores")).toBeNull();
    expect(await repo.callsSince(new Date("2026-12-05T20:10:00Z"))).toBe(1);
  });

  it("does not count a call whose data failed to store as a success", async () => {
    await success(t0);
    await repo.logCall({ endpoint: "odds", calledAt: t1, httpStatus: 200, dailyUsed: 2, dailyRemaining: 998, error: "store failed: x" });
    expect(await repo.lastSuccessAt("odds")).toEqual(t0);
  });

  it("finds the latest known remaining count, skipping failed calls", async () => {
    await success(t0);
    await repo.logCall({ endpoint: "scores", calledAt: t1, httpStatus: null, dailyUsed: null, dailyRemaining: null, error: "fetch failed" });
    expect(await repo.lastRemainingSince(new Date("2026-12-05T00:00:00Z"))).toBe(999);
    expect(await repo.lastRemainingSince(new Date("2026-12-05T20:10:00Z"))).toBeNull();
  });

  it("round-trips decimal odds and points as numbers", async () => {
    await success(t0);
    await repo.saveOdds({ events: [ev], odds: [home, away, total] }, t0);
    const { events, odds } = await repo.loadOdds(new Date("2026-12-05T18:00:00Z"));
    expect(events).toEqual([ev]);
    expect(odds).toHaveLength(3);
    expect(odds).toContainEqual(total);
  });

  it("stores a new snapshot only when the price moves and serves the latest", async () => {
    await success(t0);
    await repo.saveOdds({ events: [ev], odds: [home, away] }, t0);
    await success(t1);
    await repo.saveOdds({ events: [ev], odds: [{ ...home, priceDecimal: 2.4 }, away] }, t1);
    const { odds } = await repo.loadOdds(new Date("2026-12-05T18:00:00Z"));
    expect(odds.find((o) => o.outcome === "Detroit Pistons")?.priceDecimal).toBe(2.4);
    expect(odds).toHaveLength(2);
    const [{ n }] = await db.select({ n: count() }).from(oddsSnapshots);
    expect(n).toBe(3);
  });

  it("drops lines the latest fetch no longer returned", async () => {
    await success(t0);
    await repo.saveOdds({ events: [ev], odds: [home, away, total] }, t0);
    await success(t1);
    await repo.saveOdds({ events: [ev], odds: [home, away] }, t1);
    const { odds } = await repo.loadOdds(new Date("2026-12-05T18:00:00Z"));
    expect(odds.map((o) => o.market)).not.toContain("totals");
  });

  it("does not wipe final scores when odds arrive again", async () => {
    await repo.saveScores([{ ...ev, completed: true, homeScore: 101, awayScore: 99 }]);
    await repo.saveOdds({ events: [ev], odds: [] }, t1);
    const [row] = (await repo.loadOdds(new Date("2026-12-05T18:00:00Z"))).events;
    expect(row).toMatchObject({ completed: true, homeScore: 101, awayScore: 99 });
  });

  it("hands the lock to one caller until it expires or is released", async () => {
    const until = new Date(t0.getTime() + 30_000);
    expect(await repo.tryLock("odds", until, t0)).toBe(true);
    expect(await repo.tryLock("odds", until, t0)).toBe(false);
    expect(await repo.tryLock("scores", until, t0)).toBe(true);
    expect(await repo.tryLock("odds", new Date(t0.getTime() + 90_000), new Date(t0.getTime() + 31_000))).toBe(true);
    await repo.releaseLock("odds");
    expect(await repo.tryLock("odds", until, t0)).toBe(true);
  });
});
