import type { Market } from "@/db/schema";

export type SlipLeg = {
  /** eventId|market: one selection per game and market. */
  key: string;
  eventId: string;
  market: Market;
  selection: string;
  point: number | null;
  /** What the slip shows, e.g. "Detroit Pistons −4,5". */
  label: string;
  game: string;
  /** As typed, decimal comma allowed. */
  odds: string;
  modelProb: number | null;
  valueFlag: boolean;
};

export const STRATEGY_LABELS = {
  value: "Value",
  kelly: "Kelly",
  flat: "Fix tét",
  handicap: "Hendikep",
  totals: "Összpontszám",
  rest: "Pihenőnap",
  manual: "Egyéni",
} as const;

export type StrategyKey = keyof typeof STRATEGY_LABELS;

export function defaultStrategy(legs: SlipLeg[]): StrategyKey {
  if (legs.length !== 1) return "flat";
  const [leg] = legs;
  if (leg.market === "spreads") return "handicap";
  if (leg.market === "totals") return "totals";
  return leg.valueFlag ? "value" : "manual";
}
