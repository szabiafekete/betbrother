/**
 * Fractional Kelly stake in whole HUF, capped at maxPct of the bankroll.
 * Returns 0 when the bet has no positive expected value.
 */
export function kellyStake(p: number, d: number, bankroll: number, fraction: number, maxPct: number): number {
  const edge = p * d - 1;
  if (edge <= 0 || d <= 1) return 0;
  const full = edge / (d - 1);
  const stake = Math.min(full * fraction, maxPct) * bankroll;
  return Math.floor(stake + 1e-9);
}

export function flatStake(bankroll: number, pct: number): number {
  return Math.floor(bankroll * pct + 1e-9);
}
