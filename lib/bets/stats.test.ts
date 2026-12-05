import { describe, expect, it } from "vitest";
import { bankrollSeries, strategyStats, type BetSummary } from "./stats";

let n = 0;
const bet = (p: Partial<BetSummary>): BetSummary => ({
  id: ++n,
  stake: 1000,
  totalOdds: 2,
  strategy: "value",
  status: "won",
  profit: 1000,
  settledAt: new Date("2026-12-01T10:00:00Z"),
  legs: [{ fairProbAtBet: 0.6, clv: 0.02 }],
  ...p,
});

describe("strategyStats", () => {
  const rows = strategyStats([
    bet({ status: "won", profit: 1000, legs: [{ fairProbAtBet: 0.6, clv: 0.04 }] }),
    bet({ status: "lost", profit: -1000, legs: [{ fairProbAtBet: 0.4, clv: -0.02 }] }),
    bet({ status: "void", profit: 0 }),
    bet({ status: "pending", profit: null, settledAt: null }),
    bet({ strategy: "flat", status: "push", profit: 0, legs: [{ fairProbAtBet: null, clv: null }] }),
  ]);
  const value = rows.find((r) => r.strategy === "value")!;

  it("sums profit and stake of settled bets, without voids", () => {
    expect(value).toMatchObject({ settled: 2, open: 1, staked: 2000, profit: 0, roi: 0 });
  });
  it("counts hits over won and lost bets", () => expect(value.hitRate).toBe(0.5));
  it("averages the model's chance at bet time", () => expect(value.expectedHitRate).toBeCloseTo(0.5, 10));
  it("averages CLV", () => expect(value.avgClv).toBeCloseTo(0.01, 10));
  it("leaves rates empty when nothing can be measured", () => {
    const flat = rows.find((r) => r.strategy === "flat")!;
    expect(flat).toMatchObject({ settled: 1, hitRate: null, expectedHitRate: null, avgClv: null, profit: 0 });
  });
  it("adds an all-strategies row first", () => {
    expect(rows[0]).toMatchObject({ strategy: "all", settled: 3, open: 1, staked: 3000, profit: 0 });
  });
  it("multiplies leg chances for an accumulator", () => {
    const [all] = strategyStats([bet({ legs: [{ fairProbAtBet: 0.5, clv: null }, { fairProbAtBet: 0.6, clv: null }] })]);
    expect(all.expectedHitRate).toBeCloseTo(0.3, 10);
  });
});

describe("bankrollSeries", () => {
  it("starts at the bankroll and follows settled bets in settlement order", () => {
    const s = bankrollSeries(
      [
        bet({ profit: -500, status: "lost", settledAt: new Date("2026-12-03T10:00:00Z") }),
        bet({ profit: 800, status: "won", settledAt: new Date("2026-12-01T10:00:00Z") }),
        bet({ profit: null, status: "pending", settledAt: null }),
      ],
      100000,
    );
    expect(s.map((p) => p.bankroll)).toEqual([100000, 100800, 100300]);
    expect(s[1].date).toBe("2026-12-01T10:00:00.000Z");
  });
  it("is just the start for no settled bets", () => expect(bankrollSeries([], 5000)).toEqual([{ date: null, bankroll: 5000 }]));
});
