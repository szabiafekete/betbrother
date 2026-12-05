import { describe, expect, it } from "vitest";
import { flatStake, kellyStake } from "./stake";

describe("kellyStake", () => {
  it("bets a quarter of full Kelly, rounded down to whole HUF", () =>
    expect(kellyStake(0.55, 1.95, 100000, 0.25, 0.02)).toBe(1907));
  it("is capped at the max stake percentage", () =>
    expect(kellyStake(0.7, 2.0, 100000, 0.25, 0.02)).toBe(2000));
  it("is zero when there is no edge", () =>
    expect(kellyStake(0.45, 1.9, 100000, 0.25, 0.02)).toBe(0));
});

describe("flatStake", () => {
  it("is a fixed share of the bankroll", () => expect(flatStake(100000, 0.01)).toBe(1000));
});
