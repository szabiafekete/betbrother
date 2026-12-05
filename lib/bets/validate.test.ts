import { describe, expect, it } from "vitest";
import { validateBet } from "./validate";

const leg = { eventId: "919107", market: "h2h", selection: "Detroit Pistons", point: null, odds: "2,48", modelProb: 0.45 };
const base = { stake: "1000", strategy: "value", note: "", legs: [leg] };
const errorsOf = (input: unknown) => {
  const r = validateBet(input);
  return r.ok ? {} : r.errors;
};

describe("validateBet", () => {
  it("accepts a valid single and fills fair probability and EV", () => {
    const r = validateBet(base);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value).toMatchObject({ stake: 1000, strategy: "value", note: null });
    expect(r.value.legs[0]).toMatchObject({ oddsDecimal: 2.48, fairProbAtBet: 0.45, point: null });
    expect(r.value.legs[0].evAtBet).toBeCloseTo(0.45 * 2.48 - 1, 10);
  });
  it("accepts a stake with spaces", () => expect(validateBet({ ...base, stake: "12 500" }).ok).toBe(true));
  it("rejects a stake under 100 Ft", () => expect(errorsOf({ ...base, stake: "50" }).stake).toBe("Legalább 100 Ft."));
  it("rejects a stake that is not a whole number", () => expect(errorsOf({ ...base, stake: "100,5" })).toHaveProperty("stake"));
  it("rejects American odds", () => expect(errorsOf({ ...base, legs: [{ ...leg, odds: "185" }] })).toHaveProperty("legs.0.odds"));
  it("rejects two legs on the same game and market", () =>
    expect(errorsOf({ ...base, legs: [leg, { ...leg, selection: "Boston Celtics", odds: "1,41" }] })).toHaveProperty("legs"));
  it("allows two markets of the same game", () =>
    expect(validateBet({ ...base, legs: [leg, { ...leg, market: "totals", selection: "Over", point: 221.5, odds: "1,90" }] }).ok).toBe(true));
  it("rejects a line that is not a multiple of 0.5", () =>
    expect(errorsOf({ ...base, legs: [{ ...leg, market: "spreads", point: 4.3 }] })).toHaveProperty("legs.0.point"));
  it("requires a line for handicap and totals", () =>
    expect(errorsOf({ ...base, legs: [{ ...leg, market: "totals", selection: "Over", point: null }] })).toHaveProperty("legs.0.point"));
  it("rejects an unknown strategy", () => expect(errorsOf({ ...base, strategy: "lucky" })).toHaveProperty("strategy"));
  it("rejects an empty slip", () => expect(errorsOf({ ...base, legs: [] })).toHaveProperty("legs"));
  it("rejects more than 20 legs", () =>
    expect(errorsOf({ ...base, legs: Array.from({ length: 21 }, (_, i) => ({ ...leg, eventId: `e${i}` })) })).toHaveProperty("legs"));
  it("keeps a trimmed note", () => {
    const r = validateBet({ ...base, note: "  késői meccs  " });
    expect(r.ok && r.value.note).toBe("késői meccs");
  });
  it("rejects garbage", () => expect(validateBet("x").ok).toBe(false));
  it("caps the potential payout", () =>
    expect(errorsOf({ ...base, stake: "5000000", legs: [{ ...leg, odds: "999,00" }] })).toHaveProperty("stake"));
});
