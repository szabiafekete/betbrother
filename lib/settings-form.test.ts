import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, validateSettings } from "./settings";
import { fromSettingsForm, toSettingsForm } from "./settings-form";

describe("settings form", () => {
  it("shows percentages as percent and decimals with a comma", () =>
    expect(toSettingsForm(DEFAULT_SETTINGS)).toMatchObject({
      bankroll: "100000",
      evThreshold: "3",
      kellyFraction: "0,25",
      maxStakePct: "2",
      flatStakePct: "1",
      spreadSigma: "12",
      b2bPoints: "−2",
      devigMethod: "proportional",
    }));

  it("round-trips the defaults", () => expect(validateSettings(fromSettingsForm(toSettingsForm(DEFAULT_SETTINGS)))).toEqual({ ok: true, value: DEFAULT_SETTINGS }));

  it("reads decimal commas, spaces and minus signs", () => {
    const v = fromSettingsForm({ ...toSettingsForm(DEFAULT_SETTINGS), bankroll: "150 000", evThreshold: "4,5", b2bPoints: "−1,5" });
    expect(v).toMatchObject({ bankroll: 150000, evThreshold: 0.045, b2bPoints: -1.5 });
  });

  it("turns text into an error, not a number", () => {
    const r = validateSettings(fromSettingsForm({ ...toSettingsForm(DEFAULT_SETTINGS), kellyFraction: "sok" }));
    expect(r.ok).toBe(false);
  });
});

describe("fromSettingsForm with unexpected input", () => {
  it("does not throw on non-string values", () => {
    const r = validateSettings(fromSettingsForm({ ...toSettingsForm(DEFAULT_SETTINGS), bankroll: 5 as unknown as string }));
    expect(r.ok).toBe(false);
  });
});
