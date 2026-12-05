import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "./settings";
import { withCurrentBankroll } from "./settings";

describe("withCurrentBankroll", () => {
  it("adds settled profit to the starting bankroll", () =>
    expect(withCurrentBankroll(DEFAULT_SETTINGS, 12500).bankroll).toBe(112500));
  it("never goes below zero", () => expect(withCurrentBankroll(DEFAULT_SETTINGS, -150000).bankroll).toBe(0));
  it("leaves the other settings alone", () =>
    expect(withCurrentBankroll(DEFAULT_SETTINGS, 1).kellyFraction).toBe(DEFAULT_SETTINGS.kellyFraction));
});
