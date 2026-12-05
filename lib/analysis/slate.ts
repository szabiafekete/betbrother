import { devig, expectedValue, margin } from "@/lib/math/odds";
import { flatStake, kellyStake } from "@/lib/math/stake";
import { predict, type Prediction } from "@/lib/model/predict";
import type { Ratings } from "@/lib/model/ratings";
import { easternDate, isBackToBack } from "@/lib/model/rest";
import type { EventRow, OddsRow } from "@/lib/propline/types";
import type { Settings } from "@/lib/settings";

export type Flag = "value" | "b2b" | "low-data";

export type Side = {
  team: string;
  tippmixOdds: number | null;
  tippmixFairProb: number | null;
  tippmixFairOdds: number | null;
  modelProb: number;
  modelFairOdds: number;
  ev: number | null;
  kellyStake: number;
  flatStake: number;
  flags: Flag[];
};

export type MatchRow = {
  event: EventRow;
  nbaDate: string;
  tippmixMargin: number | null;
  prediction: Prediction;
  home: Side;
  away: Side;
  bestEv: number | null;
  /** False until at least one finished game exists; value and stakes stay empty. */
  modelReady: boolean;
};

export type View = "tippmix" | "model";

const WINDOW_MS = 36 * 60 * 60_000;

function tippmixPrice(odds: OddsRow[], eventId: string, team: string): number | null {
  return odds.find((o) => o.eventId === eventId && o.bookmaker === "tippmix" && o.market === "h2h" && o.outcome === team)?.priceDecimal ?? null;
}

function side(
  team: string,
  price: number | null,
  fairProb: number | null,
  modelProb: number,
  flags: Flag[],
  s: Settings,
  modelReady: boolean,
): Side {
  const ev = price === null || !modelReady ? null : expectedValue(modelProb, price);
  const allFlags: Flag[] = ev !== null && ev >= s.evThreshold ? ["value", ...flags] : flags;
  return {
    team,
    tippmixOdds: price,
    tippmixFairProb: fairProb,
    tippmixFairOdds: fairProb === null ? null : 1 / fairProb,
    modelProb,
    modelFairOdds: 1 / modelProb,
    ev,
    kellyStake: price === null || !modelReady ? 0 : kellyStake(modelProb, price, s.bankroll, s.kellyFraction, s.maxStakePct),
    flatStake: flatStake(s.bankroll, s.flatStakePct),
    flags: allFlags,
  };
}

/**
 * Games starting within the next 36 hours, each with the Tippmix view (margin, no-vig odds)
 * and the model view (probability, EV, stakes). `events` should hold all known games,
 * finished ones included, so back-to-backs can be detected.
 */
export function buildSlate(events: EventRow[], odds: OddsRow[], ratings: Ratings, s: Settings, now: Date): MatchRow[] {
  const from = now.getTime();
  const to = from + WINDOW_MS;
  const modelReady = Object.keys(ratings.teams).length > 0;
  return events
    .filter((e) => !e.completed && e.commenceTime.getTime() > from && e.commenceTime.getTime() <= to)
    .map((event) => {
      const prediction = predict(event, ratings, events, s);
      const homePrice = tippmixPrice(odds, event.id, event.homeTeam);
      const awayPrice = tippmixPrice(odds, event.id, event.awayTeam);
      const both = homePrice !== null && awayPrice !== null;
      const fair = both ? devig([homePrice, awayPrice], s.devigMethod) : [null, null];

      const flagsFor = (team: string): Flag[] => [
        ...(isBackToBack(team, event.commenceTime, events) ? (["b2b"] as const) : []),
        ...(prediction.lowData ? (["low-data"] as const) : []),
      ];
      const home = side(event.homeTeam, homePrice, fair[0], prediction.homeWinProb, flagsFor(event.homeTeam), s, modelReady);
      const away = side(event.awayTeam, awayPrice, fair[1], 1 - prediction.homeWinProb, flagsFor(event.awayTeam), s, modelReady);
      const evs = [home.ev, away.ev].filter((v): v is number => v !== null);

      return {
        event,
        nbaDate: easternDate(event.commenceTime),
        tippmixMargin: both ? margin([homePrice, awayPrice]) : null,
        prediction,
        home,
        away,
        bestEv: evs.length ? Math.max(...evs) : null,
        modelReady,
      };
    });
}

const nullsLast = (a: number | null, b: number | null, dir: 1 | -1) => {
  if (a === null && b === null) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return (a - b) * dir;
};

export function sortForView(rows: MatchRow[], view: View): MatchRow[] {
  return [...rows].sort(
    (a, b) =>
      (view === "tippmix" ? nullsLast(a.tippmixMargin, b.tippmixMargin, 1) : nullsLast(a.bestEv, b.bestEv, -1)) ||
      a.event.commenceTime.getTime() - b.event.commenceTime.getTime(),
  );
}
