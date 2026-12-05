import { describe, expect, it } from "vitest";
import { normalInv } from "@/lib/math/models";
import type { Ratings } from "@/lib/model/ratings";
import type { EventRow, OddsRow } from "@/lib/propline/types";
import { DEFAULT_SETTINGS, type Settings } from "@/lib/settings";
import { buildSlate, sortForView, type MatchRow } from "./slate";

const now = new Date("2026-12-05T21:00:00Z");
const settings: Settings = { ...DEFAULT_SETTINGS, homePoints: 0 };

const ev = (id: string, home: string, away: string, iso: string, extra: Partial<EventRow> = {}): EventRow => ({
  id, homeTeam: home, awayTeam: away, commenceTime: new Date(iso), completed: false, homeScore: null, awayScore: null, ...extra,
});
const h2h = (eventId: string, team: string, price: number): OddsRow => ({
  eventId, bookmaker: "tippmix", market: "h2h", outcome: team, point: null, priceDecimal: price,
});
/** Ratings that give the home team exactly `p` to win with σ 12 and no home court. */
const ratingsFor = (home: string, away: string, p: number, games = 10): Ratings => ({
  mu: 110,
  teams: { [home]: { att: normalInv(p) * 12, def: 0, games }, [away]: { att: 0, def: 0, games } },
});

describe("buildSlate", () => {
  const game = ev("g1", "Detroit Pistons", "Boston Celtics", "2026-12-06T00:40:00Z");

  it("computes Tippmix margin and fair odds", () => {
    const [row] = buildSlate([game], [h2h("g1", "Detroit Pistons", 2.48), h2h("g1", "Boston Celtics", 1.41)], ratingsFor("Detroit Pistons", "Boston Celtics", 0.4), settings, now);
    expect(row.tippmixMargin).toBeCloseTo(0.1125, 3);
    expect(row.home.tippmixFairProb! + row.away.tippmixFairProb!).toBeCloseTo(1, 10);
    expect(row.home.tippmixFairOdds).toBeCloseTo(1 / row.home.tippmixFairProb!, 10);
  });

  it("flags value when the model beats the Tippmix price", () => {
    const [row] = buildSlate([game], [h2h("g1", "Detroit Pistons", 1.95), h2h("g1", "Boston Celtics", 1.8)], ratingsFor("Detroit Pistons", "Boston Celtics", 0.55), settings, now);
    expect(row.home.modelProb).toBeCloseTo(0.55, 6);
    expect(row.away.modelProb).toBeCloseTo(0.45, 6);
    expect(row.home.ev).toBeCloseTo(0.0725, 4);
    expect(row.home.flags).toContain("value");
    expect(row.home.kellyStake).toBe(1907);
    expect(row.home.flatStake).toBe(1000);
    expect(row.away.kellyStake).toBe(0);
    expect(row.bestEv).toBeCloseTo(0.0725, 4);
  });

  it("does not flag value below the threshold", () => {
    const [row] = buildSlate([game], [h2h("g1", "Detroit Pistons", 1.95), h2h("g1", "Boston Celtics", 1.8)], ratingsFor("Detroit Pistons", "Boston Celtics", 0.5), settings, now);
    expect(row.home.flags).not.toContain("value");
  });

  it("keeps a game without Tippmix odds", () => {
    const [row] = buildSlate([game], [], ratingsFor("Detroit Pistons", "Boston Celtics", 0.6), settings, now);
    expect(row.home.tippmixOdds).toBeNull();
    expect(row.home.ev).toBeNull();
    expect(row.tippmixMargin).toBeNull();
    expect(row.bestEv).toBeNull();
    expect(row.home.modelFairOdds).toBeCloseTo(1 / 0.6, 6);
  });

  it("flags low data and back-to-backs", () => {
    const yesterday = ev("y", "Boston Celtics", "Miami Heat", "2026-12-05T00:30:00Z", { completed: true, homeScore: 100, awayScore: 90 });
    const [row] = buildSlate([game, yesterday], [], ratingsFor("Detroit Pistons", "Boston Celtics", 0.5, 2), settings, now);
    expect(row.away.flags).toEqual(expect.arrayContaining(["b2b", "low-data"]));
    expect(row.home.flags).not.toContain("b2b");
  });

  it("groups a 02:30 Budapest game into the previous US day", () => {
    const late = ev("late", "Portland Trail Blazers", "Memphis Grizzlies", "2026-12-06T01:30:00Z");
    expect(buildSlate([late], [], { mu: 110, teams: {} }, settings, now)[0].nbaDate).toBe("2026-12-05");
  });

  it("shows only games starting in the next 36 hours", () => {
    const started = ev("s", "A", "B", "2026-12-05T20:00:00Z");
    const far = ev("f", "C", "D", "2026-12-07T13:00:00Z"); // 40 h ahead
    const done = ev("d", "E", "F", "2026-12-06T02:00:00Z", { completed: true, homeScore: 1, awayScore: 2 });
    const ids = buildSlate([started, far, done, game], [], { mu: 110, teams: {} }, settings, now).map((r) => r.event.id);
    expect(ids).toEqual(["g1"]);
  });
});

describe("sortForView", () => {
  const row = (id: string, iso: string, margin: number | null, bestEv: number | null) =>
    ({ event: ev(id, "H", "A", iso), tippmixMargin: margin, bestEv }) as unknown as MatchRow;
  const rows = [
    row("a", "2026-12-06T01:00:00Z", 0.12, -0.05),
    row("b", "2026-12-06T00:00:00Z", null, null),
    row("c", "2026-12-06T02:00:00Z", 0.09, 0.04),
    row("d", "2026-12-06T00:30:00Z", 0.09, -0.01),
  ];
  it("orders the Tippmix view by margin, lowest first, ties by kickoff", () =>
    expect(sortForView(rows, "tippmix").map((r) => r.event.id)).toEqual(["d", "c", "a", "b"]));
  it("orders the model view by best value, nulls last", () =>
    expect(sortForView(rows, "model").map((r) => r.event.id)).toEqual(["c", "d", "a", "b"]));
});

describe("buildSlate without any results", () => {
  it("shows no value and no stake until the model has data", () => {
    const g = ev("g9", "A", "B", "2026-12-06T00:40:00Z");
    const [row] = buildSlate([g], [h2h("g9", "A", 1.95), h2h("g9", "B", 1.9)], { mu: 0, teams: {} }, settings, now);
    expect(row.modelReady).toBe(false);
    expect(row.home.ev).toBeNull();
    expect(row.home.kellyStake).toBe(0);
    expect(row.bestEv).toBeNull();
    expect(row.tippmixMargin).not.toBeNull();
  });
});
