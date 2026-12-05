import { describe, expect, it } from "vitest";
import { legLabel, statusLabel } from "./labels";

describe("legLabel", () => {
  it("names a moneyline pick by team", () => expect(legLabel({ market: "h2h", selection: "Utah Jazz", point: null })).toBe("Utah Jazz"));
  it("adds the handicap", () => expect(legLabel({ market: "spreads", selection: "Utah Jazz", point: -4.5 })).toBe("Utah Jazz −4,5"));
  it("shows a positive handicap with plus", () => expect(legLabel({ market: "spreads", selection: "Utah Jazz", point: 3 })).toBe("Utah Jazz +3,0"));
  it("writes totals in Hungarian", () => expect(legLabel({ market: "totals", selection: "Over", point: 221.5 })).toBe("Több mint 221,5"));
  it("writes unders in Hungarian", () => expect(legLabel({ market: "totals", selection: "Under", point: 210 })).toBe("Kevesebb mint 210,0"));
});

describe("statusLabel", () => {
  it.each([["pending", "Függőben"], ["won", "Nyert"], ["lost", "Vesztett"], ["push", "Visszajár"], ["void", "Érvénytelen"]] as const)(
    "%s → %s",
    (s, l) => expect(statusLabel(s)).toBe(l),
  );
});
