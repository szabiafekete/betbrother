import { describe, expect, it } from "vitest";
import { adjustProb, normalCdf, overProb, spreadWinProb } from "./models";

describe("normalCdf", () => {
  it("is 0.5 at zero", () => expect(normalCdf(0)).toBeCloseTo(0.5, 6));
  it("is 0.975 at 1.96", () => expect(normalCdf(1.96)).toBeCloseTo(0.975, 3));
});

describe("spreadWinProb", () => {
  it("turns a −5.5 handicap into a win chance", () => expect(spreadWinProb(-5.5, 12)).toBeCloseTo(0.6767, 3));
  it("gives an underdog +5.5 the complement", () =>
    expect(spreadWinProb(5.5, 12)).toBeCloseTo(1 - spreadWinProb(-5.5, 12), 10));
});

describe("overProb", () => {
  it("prices an over below the expected total", () => expect(overProb(225.5, 228, 19)).toBeCloseTo(0.5523, 3));
});

describe("adjustProb", () => {
  it("shifts a coin flip by points", () => expect(adjustProb(0.5, 2, 12)).toBeCloseTo(normalCdf(2 / 12), 4));
  it("round-trips with zero shift", () => expect(adjustProb(0.63, 0, 12)).toBeCloseTo(0.63, 6));
});
