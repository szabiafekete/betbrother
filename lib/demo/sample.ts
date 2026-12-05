/**
 * Preview data for the design review. The matchups and Tippmix prices are the real
 * 5 December 2026 slate from the first API call; ratings and past results are synthetic.
 * Shown only with a visible "Mintaadatok" label.
 */
import { normalInv } from "@/lib/math/models";
import { devig } from "@/lib/math/odds";
import type { Ratings } from "@/lib/model/ratings";
import type { EventRow, OddsRow } from "@/lib/propline/types";

export const SAMPLE_NOW = new Date("2026-12-05T21:00:00Z");

const games: [id: string, iso: string, home: string, away: string, homeOdds: number, awayOdds: number][] = [
  ["919107", "2026-12-06T00:40:00Z", "Detroit Pistons", "Boston Celtics", 2.48, 1.41],
  ["919108", "2026-12-06T03:10:00Z", "Portland Trail Blazers", "Memphis Grizzlies", 1.5, 2.26],
  ["927965", "2026-12-06T20:30:00Z", "Houston Rockets", "Phoenix Suns", 1.22, 3.4],
  ["927966", "2026-12-06T22:00:00Z", "Utah Jazz", "Milwaukee Bucks", 1.54, 2.17],
  ["927967", "2026-12-06T23:00:00Z", "New York Knicks", "Washington Wizards", 1.16, 4.05],
  ["927968", "2026-12-06T23:00:00Z", "Cleveland Cavaliers", "Orlando Magic", 1.65, 1.99],
  ["927969", "2026-12-07T00:00:00Z", "Oklahoma City Thunder", "Los Angeles Lakers", 1.98, 1.66],
  ["927970", "2026-12-07T00:00:00Z", "Minnesota Timberwolves", "Los Angeles Clippers", 1.29, 2.99],
  ["927971", "2026-12-07T02:00:00Z", "Denver Nuggets", "Sacramento Kings", 1.09, 5.25],
];

// Synthetic model: each home team rated so the model sits a few points away from
// Tippmix's own margin-free price, as a real model would on most nights.
const modelEdge: Record<string, number> = {
  "919107": 0.0, "919108": -0.02, "927965": -0.01, "927966": 0.01, "927967": 0.02,
  "927968": -0.03, "927969": 0.0, "927970": -0.01, "927971": 0.01,
};
const LOW_DATA_TEAM = "Oklahoma City Thunder";

export function sampleRatings(homePoints = 2, sigma = 12): Ratings {
  const teams: Ratings["teams"] = {};
  for (const [id, , home, away, ho, ao] of games) {
    const [fairHome] = devig([ho, ao], "proportional");
    const p = Math.min(0.97, Math.max(0.03, fairHome + modelEdge[id]));
    teams[home] = { att: normalInv(p) * sigma - homePoints, def: 0, games: home === LOW_DATA_TEAM ? 2 : 14 };
    teams[away] = { att: 0, def: 0, games: 14 };
  }
  return { mu: 112.4, teams };
}

// Deterministic synthetic margins for each team's last five games.
const pastMargins = [8, -3, 12, 5, -1, -7, 4, 15, -9, 2, 6, -11, 3, 10, -4];

export function sampleEvents(): EventRow[] {
  const upcoming: EventRow[] = games.map(([id, iso, home, away]) => ({
    id, homeTeam: home, awayTeam: away, commenceTime: new Date(iso), completed: false, homeScore: null, awayScore: null,
  }));
  const teams = games.flatMap(([, , home, away]) => [home, away]);
  const past: EventRow[] = [];
  teams.forEach((team, t) => {
    for (let k = 0; k < 5; k++) {
      const m = pastMargins[(t * 3 + k) % pastMargins.length];
      const day = 29 - k * 2;
      past.push({
        id: `past-${t}-${k}`,
        homeTeam: team,
        awayTeam: "Ellenfél",
        commenceTime: new Date(Date.UTC(2026, 10, day, 1, 0)),
        completed: true,
        homeScore: 110 + Math.max(m, 0),
        awayScore: 110 + Math.max(-m, 0),
      });
    }
  });
  // Boston played on 4 December (US time): back-to-back tonight.
  past.push({
    id: "past-bos-b2b", homeTeam: "Boston Celtics", awayTeam: "Ellenfél",
    commenceTime: new Date("2026-12-05T00:30:00Z"), completed: true, homeScore: 118, awayScore: 111,
  });
  return [...upcoming, ...past];
}

export function sampleOdds(): OddsRow[] {
  return games.flatMap(([id, , home, away, ho, ao]) => [
    { eventId: id, bookmaker: "tippmix", market: "h2h" as const, outcome: home, point: null, priceDecimal: ho },
    { eventId: id, bookmaker: "tippmix", market: "h2h" as const, outcome: away, point: null, priceDecimal: ao },
  ]);
}

/** Selections the preview shows as already logged (red biro ring). */
export const SAMPLE_LOGGED = new Set(["919107|Detroit Pistons"]);
