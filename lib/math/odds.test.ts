import { describe, expect, it } from "vitest";
import { accumulator, americanToDecimal, devig, expectedValue, impliedProb, margin } from "./odds";

describe("americanToDecimal", () => {
  it("converts negative American odds", () => expect(americanToDecimal(-110)).toBeCloseTo(1.9091, 4));
  it("converts positive American odds", () => expect(americanToDecimal(150)).toBeCloseTo(2.5, 4));
});

describe("impliedProb", () => {
  it("is the inverse of decimal odds", () => expect(impliedProb(2.5)).toBeCloseTo(0.4, 10));
});

describe("margin", () => {
  it("is the overround above 100%", () => expect(margin([1.9, 1.9])).toBeCloseTo(0.0526, 4));
});

describe("devig", () => {
  it("proportional splits an even market 50/50", () => {
    const [a, b] = devig([1.9, 1.9], "proportional");
    expect(a).toBeCloseTo(0.5, 10);
    expect(b).toBeCloseTo(0.5, 10);
  });
  it("power sums to 1 and gives the favourite more than proportional", () => {
    const pw = devig([1.5, 2.6], "power");
    expect(pw[0] + pw[1]).toBeCloseTo(1, 6);
    expect(pw[0]).toBeGreaterThan(devig([1.5, 2.6], "proportional")[0]);
  });
});

describe("expectedValue", () => {
  it("is p × odds − 1", () => expect(expectedValue(0.55, 1.95)).toBeCloseTo(0.0725, 4));
});

describe("accumulator", () => {
  it("multiplies odds and probabilities", () => {
    const acc = accumulator([{ p: 0.5, d: 2.1 }, { p: 0.6, d: 1.7 }]);
    expect(acc.odds).toBeCloseTo(3.57, 10);
    expect(acc.p).toBeCloseTo(0.3, 10);
    expect(acc.ev).toBeCloseTo(0.071, 3);
  });
});
