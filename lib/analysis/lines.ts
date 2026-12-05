import { expectedValue } from "@/lib/math/odds";
import { flatStake, kellyStake } from "@/lib/math/stake";
import { handicapProb, totalProb, type Prediction } from "@/lib/model/predict";
import type { Settings } from "@/lib/settings";

export type LineInput =
  | { market: "spreads"; side: "home" | "away"; line: number; odds: number }
  | { market: "totals"; side: "over" | "under"; line: number; odds: number };

export type LinePrice = { prob: number; fairOdds: number; ev: number; kellyStake: number; flatStake: number };

/** Model price for a handicap or total line typed in from Tippmix. */
export function priceLine(input: LineInput, p: Prediction, s: Settings): LinePrice {
  const prob =
    input.market === "spreads"
      ? handicapProb(input.side, input.line, p, s.spreadSigma)
      : totalProb(input.side, input.line, p, s.totalsSigma);
  return {
    prob,
    fairOdds: 1 / prob,
    ev: expectedValue(prob, input.odds),
    kellyStake: kellyStake(prob, input.odds, s.bankroll, s.kellyFraction, s.maxStakePct),
    flatStake: flatStake(s.bankroll, s.flatStakePct),
  };
}
