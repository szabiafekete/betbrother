import { describe, expect, it } from "vitest";
import type { EventRow } from "@/lib/propline/types";
import { formLine } from "./form";

const g = (id: string, home: string, away: string, hs: number | null, as: number | null, iso: string): EventRow => ({
  id, homeTeam: home, awayTeam: away, commenceTime: new Date(iso), completed: hs !== null, homeScore: hs, awayScore: as,
});
const before = new Date("2026-12-06T00:00:00Z");

describe("formLine", () => {
  const events = [
    g("1", "BOS", "MIA", 110, 102, "2026-11-28T00:30:00Z"),
    g("2", "NYK", "BOS", 99, 96, "2026-11-30T00:30:00Z"),
    g("3", "BOS", "ATL", 120, 108, "2026-12-02T00:30:00Z"),
    g("4", "PHI", "BOS", 100, 105, "2026-12-04T00:30:00Z"),
    g("5", "BOS", "CHI", null, null, "2026-12-07T00:30:00Z"),
    g("6", "DET", "MIA", 101, 99, "2026-12-03T00:30:00Z"),
  ];
  it("lists the team's margins, most recent first", () => expect(formLine("BOS", events, before)).toEqual([5, 12, -3, 8]));
  it("stops at the requested count", () => expect(formLine("BOS", events, before, 2)).toEqual([5, 12]));
  it("ignores games after the cut-off and unfinished games", () =>
    expect(formLine("BOS", events, new Date("2026-12-01T00:00:00Z"))).toEqual([-3, 8]));
  it("is empty for an unknown team", () => expect(formLine("LAL", events, before)).toEqual([]));
});
