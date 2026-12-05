import { describe, expect, it } from "vitest";
import type { EventRow } from "@/lib/propline/types";
import { fitRatings } from "./ratings";

let seq = 0;
const game = (home: string, away: string, hs: number, as: number, iso = "2026-11-20T00:00:00Z"): EventRow => ({
  id: `g${++seq}`,
  homeTeam: home,
  awayTeam: away,
  commenceTime: new Date(iso),
  completed: true,
  homeScore: hs,
  awayScore: as,
});

const series = (n: number) =>
  Array.from({ length: n }, () => [game("A", "B", 110, 100), game("B", "A", 106, 100)]).flat();

describe("fitRatings", () => {
  it("sets mu to the mean points per team per game", () => {
    const r = fitRatings(series(5), { homePoints: 8, shrink: 0 });
    expect(r.mu).toBeCloseTo(104, 6);
  });

  it("counts games per team", () => {
    const r = fitRatings(series(5), { homePoints: 8, shrink: 0 });
    expect(r.teams.A.games).toBe(10);
    expect(r.teams.B.games).toBe(10);
  });

  it("ignores games that are not completed", () => {
    const open = { ...game("A", "B", 0, 0), completed: false, homeScore: null, awayScore: null };
    const r = fitRatings([...series(2), open], { homePoints: 8, shrink: 0 });
    expect(r.teams.A.games).toBe(4);
  });

  it("shrinks ratings toward zero with few games", () => {
    const games = [game("A", "B", 120, 100)];
    const loose = fitRatings(games, { homePoints: 2, shrink: 0 });
    const tight = fitRatings(games, { homePoints: 2, shrink: 5 });
    const size = (r: typeof loose) => Math.abs(r.teams.A.att) + Math.abs(r.teams.B.def);
    expect(size(tight)).toBeLessThan(size(loose));
  });

  it("returns no teams for no games", () => {
    expect(fitRatings([], { homePoints: 2, shrink: 5 }).teams).toEqual({});
  });
});
