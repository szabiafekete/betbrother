import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, validateSettings } from "./settings";

describe("DEFAULT_SETTINGS", () => {
  it("matches the agreed defaults", () =>
    expect(DEFAULT_SETTINGS).toEqual({
      bankroll: 100000,
      devigMethod: "proportional",
      evThreshold: 0.03,
      kellyFraction: 0.25,
      maxStakePct: 0.02,
      flatStakePct: 0.01,
      spreadSigma: 12,
      totalsSigma: 19,
      homePoints: 2,
      b2bPoints: -2,
      ratingShrink: 5,
    }));
  it("passes validation", () => expect(validateSettings(DEFAULT_SETTINGS)).toEqual({ ok: true, value: DEFAULT_SETTINGS }));
});

describe("validateSettings", () => {
  const withField = (patch: Record<string, unknown>) => validateSettings({ ...DEFAULT_SETTINGS, ...patch });
  const errorsOf = (patch: Record<string, unknown>) => {
    const r = withField(patch);
    return r.ok ? {} : r.errors;
  };

  it("rejects a Kelly fraction of 0", () => expect(errorsOf({ kellyFraction: 0 })).toHaveProperty("kellyFraction"));
  it("rejects a Kelly fraction above 1", () => expect(errorsOf({ kellyFraction: 1.5 })).toHaveProperty("kellyFraction"));
  it("accepts full Kelly", () => expect(withField({ kellyFraction: 1 }).ok).toBe(true));
  it("rejects a max stake above 10%", () => expect(errorsOf({ maxStakePct: 0.11 })).toHaveProperty("maxStakePct"));
  it("rejects a non-positive spread sigma", () => expect(errorsOf({ spreadSigma: 0 })).toHaveProperty("spreadSigma"));
  it("rejects a non-positive totals sigma", () => expect(errorsOf({ totalsSigma: 0 })).toHaveProperty("totalsSigma"));
  it("rejects a negative rating shrink", () => expect(errorsOf({ ratingShrink: -1 })).toHaveProperty("ratingShrink"));
  it("accepts no shrink", () => expect(withField({ ratingShrink: 0 }).ok).toBe(true));
  it("rejects an unknown devig method", () => expect(errorsOf({ devigMethod: "shin" })).toHaveProperty("devigMethod"));
  it("rejects a bankroll that is not a whole number", () => expect(errorsOf({ bankroll: 1000.5 })).toHaveProperty("bankroll"));
  it("rejects text where a number is expected", () => expect(errorsOf({ evThreshold: "sok" })).toHaveProperty("evThreshold"));
  it("gives Hungarian error messages", () => expect(errorsOf({ kellyFraction: 0 }).kellyFraction).toMatch(/[áéíóöőúüű]/));
  it("rejects input that is not an object", () => expect(validateSettings(null).ok).toBe(false));
});
