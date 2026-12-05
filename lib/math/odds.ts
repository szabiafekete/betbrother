export type DevigMethod = "proportional" | "power";

/** American price (e.g. -110, +150) to European decimal odds. */
export function americanToDecimal(a: number): number {
  return a > 0 ? 1 + a / 100 : 1 + 100 / Math.abs(a);
}

export function impliedProb(d: number): number {
  return 1 / d;
}

/** Bookmaker margin: sum of implied probabilities above 1. */
export function margin(decimals: number[]): number {
  return decimals.reduce((sum, d) => sum + 1 / d, 0) - 1;
}

/** Remove the margin from a complete market and return fair probabilities. */
export function devig(decimals: number[], method: DevigMethod): number[] {
  const implied = decimals.map(impliedProb);
  if (method === "proportional") {
    const total = implied.reduce((a, b) => a + b, 0);
    return implied.map((q) => q / total);
  }
  // Power method: find k with sum(q_i^k) = 1. The sum falls as k grows.
  const sumPow = (k: number) => implied.reduce((s, q) => s + q ** k, 0);
  let lo = 0.5;
  let hi = 10;
  for (let i = 0; i < 200 && hi - lo > 1e-12; i++) {
    const mid = (lo + hi) / 2;
    if (sumPow(mid) > 1) lo = mid;
    else hi = mid;
  }
  const k = (lo + hi) / 2;
  return implied.map((q) => q ** k);
}

export function expectedValue(p: number, d: number): number {
  return p * d - 1;
}

/** Combined odds, probability and EV of independent legs. */
export function accumulator(legs: { p: number; d: number }[]): { odds: number; p: number; ev: number } {
  const odds = legs.reduce((acc, l) => acc * l.d, 1);
  const p = legs.reduce((acc, l) => acc * l.p, 1);
  return { odds, p, ev: p * odds - 1 };
}
