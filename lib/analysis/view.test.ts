import { describe, expect, it } from "vitest";
import { SAMPLE_LOGGED, SAMPLE_NOW, sampleEvents, sampleOdds, sampleRatings } from "@/lib/demo/sample";
import { DEFAULT_SETTINGS } from "@/lib/settings";
import { buildSlate } from "./slate";
import { toSlateView } from "./view";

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
