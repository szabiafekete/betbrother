import type { BetStatus, Strategy } from "@/db/schema";

export type BetSummary = {
  id: number;
  stake: number;
  totalOdds: number;
  strategy: Strategy;
  status: BetStatus;
  profit: number | null;
  settledAt: Date | null;
  legs: { fairProbAtBet: number | null; clv: number | null }[];
};

export type StrategyRow = {
  strategy: Strategy | "all";
  settled: number;
  open: number;
  staked: number;
  profit: number;
  roi: number | null;
  hitRate: number | null;
  expectedHitRate: number | null;
  avgClv: number | null;
};

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

/** The model's chance for the whole bet: the product of its legs, or null if any leg has none. */
const betProb = (b: BetSummary) =>
  b.legs.every((l) => l.fairProbAtBet !== null) ? b.legs.reduce((acc, l) => acc * (l.fairProbAtBet as number), 1) : null;

function summarize(strategy: StrategyRow["strategy"], bets: BetSummary[]): StrategyRow {
  const settled = bets.filter((b) => b.status !== "pending" && b.status !== "void");
  const decided = settled.filter((b) => b.status === "won" || b.status === "lost");
  const staked = settled.reduce((s, b) => s + b.stake, 0);
  const profit = settled.reduce((s, b) => s + (b.profit ?? 0), 0);
  const probs = decided.map(betProb).filter((p): p is number => p !== null);
  const clvs = settled.flatMap((b) => b.legs.map((l) => l.clv)).filter((c): c is number => c !== null);
  return {
    strategy,
    settled: settled.length,
    open: bets.filter((b) => b.status === "pending").length,
    staked,
    profit,
    roi: staked ? profit / staked : null,
    hitRate: decided.length ? decided.filter((b) => b.status === "won").length / decided.length : null,
    expectedHitRate: mean(probs),
    avgClv: mean(clvs),
  };
}

/** One row for all bets, then one per strategy that has bets. */
export function strategyStats(bets: BetSummary[]): StrategyRow[] {
  const strategies = [...new Set(bets.map((b) => b.strategy))];
  return [summarize("all", bets), ...strategies.map((s) => summarize(s, bets.filter((b) => b.strategy === s)))];
}

/** Bankroll after each settled bet, starting from `start`. */
export function bankrollSeries(bets: BetSummary[], start: number): { date: string | null; bankroll: number }[] {
  const settled = bets
    .filter((b) => b.status !== "pending" && b.settledAt !== null)
    .sort((a, b) => (a.settledAt as Date).getTime() - (b.settledAt as Date).getTime());
  const points: { date: string | null; bankroll: number }[] = [{ date: null, bankroll: start }];
  let bankroll = start;
  for (const b of settled) {
    bankroll += b.profit ?? 0;
    points.push({ date: (b.settledAt as Date).toISOString(), bankroll });
  }
  return points;
}
