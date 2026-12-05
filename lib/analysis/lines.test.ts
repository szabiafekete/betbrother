import { describe, expect, it } from "vitest";
import { normalCdf } from "@/lib/math/models";
import type { Prediction } from "@/lib/model/predict";
import { DEFAULT_SETTINGS } from "@/lib/settings";
import { priceLine } from "./lines";

const p: Prediction = { expectedMargin: 5.5, expectedTotal: 228, homeWinProb: normalCdf(5.5 / 12), lowData: false };

describe("priceLine", () => {
  it("prices a home handicap", () => {
    const r = priceLine({ market: "spreads", side: "home", line: -4.5, odds: 1.87 }, p, DEFAULT_SETTINGS);
    expect(r.prob).toBeCloseTo(normalCdf(1 / 12), 10);
    expect(r.ev).toBeCloseTo(normalCdf(1 / 12) * 1.87 - 1, 10);
    expect(r.fairOdds).toBeCloseTo(1 / r.prob, 10);
  });
  it("prices an away handicap", () =>
    expect(priceLine({ market: "spreads", side: "away", line: 4.5, odds: 1.87 }, p, DEFAULT_SETTINGS).prob).toBeCloseTo(1 - normalCdf(1 / 12), 10));
  it("prices an over with the totals sigma", () =>
    expect(priceLine({ market: "totals", side: "over", line: 221.5, odds: 1.9 }, p, DEFAULT_SETTINGS).prob).toBeCloseTo(normalCdf(6.5 / 19), 10));
  it("prices an under", () =>
    expect(priceLine({ market: "totals", side: "under", line: 221.5, odds: 1.9 }, p, DEFAULT_SETTINGS).prob).toBeCloseTo(1 - normalCdf(6.5 / 19), 10));
  it("suggests stakes from the settings", () => {
    const r = priceLine({ market: "totals", side: "over", line: 221.5, odds: 1.9 }, p, DEFAULT_SETTINGS);
    expect(r.flatStake).toBe(1000);
    expect(r.kellyStake).toBeGreaterThan(0);
    expect(r.kellyStake).toBeLessThanOrEqual(2000);
  });
});
