import { describe, expect, it } from "vitest";
import { SAMPLE_LOGGED, SAMPLE_NOW, sampleEvents, sampleOdds, sampleRatings } from "@/lib/demo/sample";
import { DEFAULT_SETTINGS } from "@/lib/settings";
import { buildSlate } from "./slate";
import { sortGames, toSlateView, type GameView } from "./view";

const events = sampleEvents();
const rows = buildSlate(events, sampleOdds(), sampleRatings(), DEFAULT_SETTINGS, SAMPLE_NOW);
const view = toSlateView(rows, events, SAMPLE_LOGGED);

describe("toSlateView", () => {
  it("keeps one entry per game with home first", () => {
    expect(view).toHaveLength(9);
    const det = view.find((g) => g.id === "919107")!;
    expect(det.sides.map((s) => s.team)).toEqual(["Detroit Pistons", "Boston Celtics"]);
  });
  it("formats time and night in Budapest terms", () => {
    const det = view.find((g) => g.id === "919107")!;
    expect(det.time).toBe("01:40");
    expect(det.night).toBe("december 5–6., szombat éjjel");
  });
  it("adds each team's form line", () => {
    const det = view.find((g) => g.id === "919107")!;
    expect(det.sides[0].form).toHaveLength(5);
  });
  it("marks logged selections", () => {
    const det = view.find((g) => g.id === "919107")!;
    expect(det.sides[0].logged).toBe(true);
    expect(det.sides[1].logged).toBe(false);
  });
  it("is plain data that survives JSON", () => expect(JSON.parse(JSON.stringify(view))).toEqual(view));
});

describe("sortGames", () => {
  const g = (id: string, iso: string, margin: number | null, bestEv: number | null) =>
    ({ id, commenceIso: iso, tippmixMargin: margin, bestEv }) as unknown as GameView;
  const games = [
    g("a", "2026-12-06T01:00:00Z", 0.12, -0.05),
    g("b", "2026-12-06T00:00:00Z", null, null),
    g("c", "2026-12-06T02:00:00Z", 0.09, 0.04),
    g("d", "2026-12-06T00:30:00Z", 0.09, -0.01),
  ];
  it("orders the Tippmix view by margin, lowest first, ties by kickoff", () =>
    expect(sortGames(games, "tippmix").map((x) => x.id)).toEqual(["d", "c", "a", "b"]));
  it("orders the model view by best value, nulls last", () =>
    expect(sortGames(games, "model").map((x) => x.id)).toEqual(["c", "d", "a", "b"]));
});
