import { normalCdf } from "@/lib/math/models";
import type { EventRow } from "@/lib/propline/types";
import type { Settings } from "@/lib/settings";
import type { Ratings, TeamRating } from "./ratings";
import { isBackToBack } from "./rest";

export type Prediction = { expectedMargin: number; expectedTotal: number; homeWinProb: number; lowData: boolean };

const MIN_GAMES = 3;
const NO_DATA: TeamRating = { att: 0, def: 0, games: 0 };

export function predict(event: EventRow, ratings: Ratings, events: EventRow[], s: Settings): Prediction {
  const home = ratings.teams[event.homeTeam] ?? NO_DATA;
  const away = ratings.teams[event.awayTeam] ?? NO_DATA;
  const half = s.homePoints / 2;
  const homePts = ratings.mu + half + home.att - away.def;
  const awayPts = ratings.mu - half + away.att - home.def;

  let margin = homePts - awayPts;
  if (isBackToBack(event.homeTeam, event.commenceTime, events)) margin += s.b2bPoints;
  if (isBackToBack(event.awayTeam, event.commenceTime, events)) margin -= s.b2bPoints;

  return {
    expectedMargin: margin,
    expectedTotal: homePts + awayPts,
    homeWinProb: normalCdf(margin / s.spreadSigma),
    lowData: home.games < MIN_GAMES || away.games < MIN_GAMES,
  };
}

/** Chance a handicap bet wins. `line` is the selected side's handicap, e.g. −4.5. Ignores the exact-push case. */
export function handicapProb(side: "home" | "away", line: number, p: Prediction, sigma: number): number {
  return side === "home" ? normalCdf((p.expectedMargin + line) / sigma) : normalCdf((line - p.expectedMargin) / sigma);
}

export function totalProb(side: "over" | "under", line: number, p: Prediction, sigma: number): number {
  const over = normalCdf((p.expectedTotal - line) / sigma);
  return side === "over" ? over : 1 - over;
}
