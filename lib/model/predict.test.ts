import { describe, expect, it } from "vitest";
import { normalCdf } from "@/lib/math/models";
import type { EventRow } from "@/lib/propline/types";
import { DEFAULT_SETTINGS } from "@/lib/settings";
import { handicapProb, predict, totalProb, type Prediction } from "./predict";
import { fitRatings } from "./ratings";

const g = (id: string, home: string, away: string, hs: number | null, as: number | null, iso: string): EventRow => ({
  id, homeTeam: home, awayTeam: away, commenceTime: new Date(iso), completed: hs !== null, homeScore: hs, awayScore: as,
});
const history = Array.from({ length: 5 }, (_, i) => [
  g(`a${i}`, "A", "B", 110, 100, `2026-11-${10 + 2 * i}T00:00:00Z`),
  g(`b${i}`, "B", "A", 106, 100, `2026-11-${11 + 2 * i}T00:00:00Z`),
]).flat();
const settings = { ...DEFAULT_SETTINGS, homePoints: 8, ratingShrink: 0 };
const ratings = fitRatings(history, { homePoints: 8, shrink: 0 });
const upcoming = g("next", "A", "B", null, null, "2026-12-06T00:30:00Z");

describe("predict", () => {
  const p = predict(upcoming, ratings, history, settings);
  it("reproduces the home margin", () => expect(p.expectedMargin).toBeCloseTo(10, 1));
  it("reproduces the total", () => expect(p.expectedTotal).toBeCloseTo(208, 1));
  it("turns the margin into a win chance", () => expect(p.homeWinProb).toBeCloseTo(normalCdf(p.expectedMargin / 12), 10));
  it("has enough data", () => expect(p.lowData).toBe(false));

  it("gives an unknown team rating 0 and flags low data", () => {
    const q = predict(g("x", "A", "Z", null, null, "2026-12-06T00:30:00Z"), ratings, history, settings);
    expect(q.lowData).toBe(true);
    expect(Number.isFinite(q.expectedMargin)).toBe(true);
  });

  it("takes 2 points off a team on a back-to-back", () => {
    const yesterday = g("y", "C", "B", null, null, "2026-12-05T00:30:00Z");
    const tired = predict(upcoming, ratings, [...history, yesterday], settings);
    expect(tired.expectedMargin - p.expectedMargin).toBeCloseTo(2, 6);
  });
});

describe("handicapProb", () => {
  const p: Prediction = { expectedMargin: 5.5, expectedTotal: 228, homeWinProb: normalCdf(5.5 / 12), lowData: false };
  it("prices the home line", () => expect(handicapProb("home", -4.5, p, 12)).toBeCloseTo(normalCdf(1 / 12), 10));
  it("prices the away line as the complement", () =>
    expect(handicapProb("away", 4.5, p, 12)).toBeCloseTo(1 - normalCdf(1 / 12), 10));
});

describe("totalProb", () => {
  const p: Prediction = { expectedMargin: 0, expectedTotal: 228, homeWinProb: 0.5, lowData: false };
  it("prices the over", () => expect(totalProb("over", 221.5, p, 19)).toBeCloseTo(normalCdf(6.5 / 19), 10));
  it("prices the under as the complement", () => expect(totalProb("under", 221.5, p, 19)).toBeCloseTo(1 - normalCdf(6.5 / 19), 10));
});
