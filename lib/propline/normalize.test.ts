import { describe, expect, it } from "vitest";
import oddsFixture from "./__fixtures__/odds.json";
import scoresFixture from "./__fixtures__/scores.json";
import { changedRows, normalizeOdds, normalizeScores } from "./normalize";
import type { ApiEvent, ApiScore, OddsRow } from "./types";

const odds = oddsFixture as unknown as ApiEvent[];
const scores = scoresFixture as unknown as ApiScore[];

describe("normalizeOdds", () => {
  const { events, odds: rows } = normalizeOdds(odds);

  it("returns one event per API event", () => {
    expect(events.map((e) => e.id)).toEqual(["919107", "927965"]);
    expect(events[0]).toMatchObject({ homeTeam: "Detroit Pistons", awayTeam: "Boston Celtics", completed: false });
    expect(events[0].commenceTime.toISOString()).toBe("2026-12-06T00:40:00.000Z");
  });

  it("converts every price to European decimal odds", () => {
    expect(rows.length).toBeGreaterThan(0);
    for (const r of rows) {
      expect(r.priceDecimal).toBeGreaterThanOrEqual(1.01);
      expect(r.priceDecimal).toBeLessThan(1000);
      expect(["h2h", "spreads", "totals"]).toContain(r.market);
    }
  });

  it("rounds decimal odds to three places", () => {
    const pistons = rows.find((r) => r.bookmaker === "tippmix" && r.outcome === "Detroit Pistons");
    expect(pistons?.priceDecimal).toBe(2.48);
  });

  it("keeps only main full-game lines and drops team totals", () => {
    const pin = rows.filter((r) => r.eventId === "919107" && r.bookmaker === "pinnacle");
    expect(pin.filter((r) => r.market === "h2h")).toHaveLength(2);
    expect(pin.filter((r) => r.market === "spreads")).toHaveLength(2);
    expect(pin.filter((r) => r.market === "totals")).toHaveLength(2);
    expect(pin.filter((r) => r.market === "totals").map((r) => r.outcome).sort()).toEqual(["Over", "Under"]);
  });

  it("returns Tippmix moneyline prices for each game", () => {
    const tip = rows.filter((r) => r.bookmaker === "tippmix");
    expect(tip.filter((r) => r.eventId === "927965")).toHaveLength(2);
    expect(tip.every((r) => r.market === "h2h" && r.point === null)).toBe(true);
  });
});

describe("normalizeScores", () => {
  const rows = normalizeScores(scores);
  it("marks final games completed with scores", () => {
    const done = rows.filter((r) => r.completed);
    expect(done).toHaveLength(3);
    expect(done.every((r) => typeof r.homeScore === "number" && typeof r.awayScore === "number")).toBe(true);
  });
  it("leaves upcoming games open without scores", () => {
    const open = rows.filter((r) => !r.completed);
    expect(open.map((r) => r.id).sort()).toEqual(["919107", "927965"]);
    expect(open.every((r) => r.homeScore === null)).toBe(true);
  });
});

describe("changedRows", () => {
  const base: OddsRow = { eventId: "1", bookmaker: "tippmix", market: "h2h", outcome: "A", point: null, priceDecimal: 1.9 };
  const other: OddsRow = { ...base, outcome: "B", priceDecimal: 1.85 };

  it("returns only the row whose price moved", () => {
    expect(changedRows([base, other], [base, { ...other, priceDecimal: 1.8 }])).toEqual([{ ...other, priceDecimal: 1.8 }]);
  });
  it("returns new rows", () => {
    const added = { ...base, market: "totals" as const, outcome: "Over", point: 220.5 };
    expect(changedRows([base], [base, added])).toEqual([added]);
  });
  it("treats a moved line as a new row", () => {
    const s = { ...base, market: "spreads" as const, point: -5.5 };
    expect(changedRows([s], [{ ...s, point: -6.5 }])).toHaveLength(1);
  });
  it("returns nothing when nothing changed", () => expect(changedRows([base, other], [other, base])).toEqual([]));
});
