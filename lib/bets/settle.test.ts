import { describe, expect, it } from "vitest";
import type { OddsRow } from "@/lib/propline/types";
import { closingLine, clv, isOverdue, settleBet, settleLeg } from "./settle";

const game = { homeTeam: "Detroit Pistons", awayTeam: "Boston Celtics", homeScore: 110, awayScore: 100 };

describe("settleLeg", () => {
  it("wins a moneyline on the winner", () => expect(settleLeg({ market: "h2h", selection: "Detroit Pistons", point: null }, game)).toBe("won"));
  it("loses a moneyline on the loser", () => expect(settleLeg({ market: "h2h", selection: "Boston Celtics", point: null }, game)).toBe("lost"));
  it("wins home −5.5 at 110–100", () => expect(settleLeg({ market: "spreads", selection: "Detroit Pistons", point: -5.5 }, game)).toBe("won"));
  it("loses home −5.5 at 105–100", () =>
    expect(settleLeg({ market: "spreads", selection: "Detroit Pistons", point: -5.5 }, { ...game, homeScore: 105 })).toBe("lost"));
  it("wins away +12 at 110–100", () => expect(settleLeg({ market: "spreads", selection: "Boston Celtics", point: 12 }, game)).toBe("won"));
  it("pushes home −10 at 110–100", () => expect(settleLeg({ market: "spreads", selection: "Detroit Pistons", point: -10 }, game)).toBe("push"));
  it("pushes over 210 at 105–105", () =>
    expect(settleLeg({ market: "totals", selection: "Over", point: 210 }, { ...game, homeScore: 105, awayScore: 105 })).toBe("push"));
  it("wins under 215.5 at 110–100", () => expect(settleLeg({ market: "totals", selection: "Under", point: 215.5 }, game)).toBe("won"));
  it("loses over 215.5 at 110–100", () => expect(settleLeg({ market: "totals", selection: "Over", point: 215.5 }, game)).toBe("lost"));
  it("rejects a team not in the game", () => expect(() => settleLeg({ market: "h2h", selection: "Miami Heat", point: null }, game)).toThrow());
});

describe("settleBet", () => {
  it("pays a winning single", () => expect(settleBet([{ result: "won", odds: 1.85 }], 1000)).toEqual({ status: "won", profit: 850 }));
  it("counts a pushed leg at 1.00 in an accumulator", () =>
    expect(settleBet([{ result: "won", odds: 2 }, { result: "push", odds: 1.9 }, { result: "won", odds: 1.5 }], 1000)).toEqual({ status: "won", profit: 2000 }));
  it("loses the stake on one lost leg", () =>
    expect(settleBet([{ result: "won", odds: 2 }, { result: "lost", odds: 1.9 }], 1000)).toEqual({ status: "lost", profit: -1000 }));
  it("stays pending while a leg is pending", () =>
    expect(settleBet([{ result: "won", odds: 2 }, { result: "pending", odds: 1.9 }], 1000)).toEqual({ status: "pending", profit: null }));
  it("loses even with a pending leg once a leg lost", () =>
    expect(settleBet([{ result: "lost", odds: 2 }, { result: "pending", odds: 1.9 }], 1000)).toEqual({ status: "lost", profit: -1000 }));
  it("returns the stake when every leg pushed", () => expect(settleBet([{ result: "push", odds: 1.9 }], 1000)).toEqual({ status: "push", profit: 0 }));
  it("treats a void leg like a push", () => expect(settleBet([{ result: "void", odds: 1.9 }, { result: "won", odds: 2 }], 500)).toEqual({ status: "won", profit: 500 }));
});

describe("closingLine", () => {
  const tip = new Date("2026-12-06T00:40:00Z");
  const row = (outcome: string, price: number, fetched: string, seen = fetched): OddsRow & { fetchedAt: Date; lastSeenAt: Date } => ({
    eventId: "g1", bookmaker: "tippmix", market: "h2h", outcome, point: null, priceDecimal: price, fetchedAt: new Date(fetched), lastSeenAt: new Date(seen),
  });
  const rows = [
    row("Detroit Pistons", 2.5, "2026-12-05T18:00:00Z"),
    row("Boston Celtics", 1.4, "2026-12-05T18:00:00Z", "2026-12-06T00:10:00Z"),
    row("Detroit Pistons", 2.4, "2026-12-05T22:00:00Z", "2026-12-06T00:10:00Z"),
    row("Detroit Pistons", 2.2, "2026-12-06T01:00:00Z"),
  ];

  it("takes the last prices before tip-off and removes the margin", () => {
    const c = closingLine(rows, tip, "Detroit Pistons")!;
    expect(c.odds).toBe(2.4);
    expect(c.fairProb).toBeCloseTo((1 / 2.4) / (1 / 2.4 + 1 / 1.4), 10);
    expect(c.minutesBefore).toBe(30);
  });
  it("ignores prices after tip-off", () => expect(closingLine(rows, tip, "Detroit Pistons")!.odds).not.toBe(2.2));
  it("returns null without snapshots", () => expect(closingLine([], tip, "Detroit Pistons")).toBeNull());
  it("returns null when one side is missing", () => expect(closingLine([rows[0]], tip, "Detroit Pistons")).toBeNull());
});

describe("clv", () => {
  it("is bet odds × closing fair probability − 1", () => expect(clv(2.1, 0.5)).toBeCloseTo(0.05, 10));
});

describe("isOverdue", () => {
  const tip = new Date("2026-12-01T00:00:00Z");
  it("is true 49 hours after tip-off", () => expect(isOverdue(tip, new Date("2026-12-03T01:00:00Z"))).toBe(true));
  it("is false 47 hours after tip-off", () => expect(isOverdue(tip, new Date("2026-12-02T23:00:00Z"))).toBe(false));
});
