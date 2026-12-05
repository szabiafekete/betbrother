import { describe, expect, it } from "vitest";
import type { EventRow } from "@/lib/propline/types";
import { easternDate, isBackToBack } from "./rest";

const ev = (home: string, away: string, iso: string): EventRow => ({
  id: `${home}-${away}-${iso}`, homeTeam: home, awayTeam: away, commenceTime: new Date(iso), completed: false, homeScore: null, awayScore: null,
});

describe("easternDate", () => {
  it("puts a 01:30 UTC tip-off on the previous US day", () => expect(easternDate(new Date("2026-12-06T01:30:00Z"))).toBe("2026-12-05"));
  it("keeps an evening game on its day", () => expect(easternDate(new Date("2026-12-06T00:00:00Z"))).toBe("2026-12-05"));
});

describe("isBackToBack", () => {
  const tonight = new Date("2026-12-07T00:30:00Z"); // 6 Dec, 19:30 ET
  it("is true when the team played the previous US day", () =>
    expect(isBackToBack("Boston Celtics", tonight, [ev("Detroit Pistons", "Boston Celtics", "2026-12-06T00:40:00Z")])).toBe(true));
  it("counts home games too", () =>
    expect(isBackToBack("Boston Celtics", tonight, [ev("Boston Celtics", "Miami Heat", "2026-12-06T00:40:00Z")])).toBe(true));
  it("is false with a day off between", () =>
    expect(isBackToBack("Boston Celtics", tonight, [ev("Detroit Pistons", "Boston Celtics", "2026-12-05T00:40:00Z")])).toBe(false));
  it("ignores other teams", () =>
    expect(isBackToBack("Boston Celtics", tonight, [ev("Detroit Pistons", "Miami Heat", "2026-12-06T00:40:00Z")])).toBe(false));
});
