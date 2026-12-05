export type Bucket = { from: number; to: number; predicted: number; actual: number; n: number };

/** Predicted vs actual win rate in 10% buckets, plus the Brier score (mean squared error, 0 is perfect). */
export function calibration(rows: { prob: number; won: boolean }[]): { buckets: Bucket[]; brier: number | null; n: number } {
  if (rows.length === 0) return { buckets: [], brier: null, n: 0 };
  const groups = new Map<number, { prob: number; won: boolean }[]>();
  for (const r of rows) {
    const i = Math.min(9, Math.floor(r.prob * 10 + 1e-9));
    groups.set(i, [...(groups.get(i) ?? []), r]);
  }
  const buckets = [...groups.entries()]
    .sort(([a], [b]) => a - b)
    .map(([i, g]) => ({
      from: i / 10,
      to: (i + 1) / 10,
      predicted: g.reduce((s, r) => s + r.prob, 0) / g.length,
      actual: g.filter((r) => r.won).length / g.length,
      n: g.length,
    }));
  const brier = rows.reduce((s, r) => s + (r.prob - (r.won ? 1 : 0)) ** 2, 0) / rows.length;
  return { buckets, brier, n: rows.length };
}
