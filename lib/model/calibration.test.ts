import { describe, expect, it } from "vitest";
import { calibration } from "./calibration";

describe("calibration", () => {
  const r = calibration([
    { prob: 0.7, won: true },
    { prob: 0.72, won: false },
    { prob: 0.2, won: false },
  ]);
  it("puts predictions into 10% buckets", () => {
    expect(r.buckets).toHaveLength(2);
    const b = r.buckets.find((x) => x.from === 0.7)!;
    expect(b).toMatchObject({ to: 0.8, n: 2, actual: 0.5 });
    expect(b.predicted).toBeCloseTo(0.71, 10);
  });
  it("computes the Brier score", () => expect(r.brier).toBeCloseTo((0.09 + 0.5184 + 0.04) / 3, 10));
  it("counts games", () => expect(r.n).toBe(3));
  it("puts 100% into the top bucket", () => expect(calibration([{ prob: 1, won: true }]).buckets[0].from).toBe(0.9));
  it("returns nothing for no games", () => expect(calibration([])).toEqual({ buckets: [], brier: null, n: 0 }));
});
