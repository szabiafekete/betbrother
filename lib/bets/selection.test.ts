import { beforeEach, describe, expect, it } from "vitest";
import type { AnyDb } from "@/db/client";
import { events } from "@/db/schema";
import { testDb } from "@/test/pglite";
import { checkSelections } from "./selection";

let db: AnyDb;
beforeEach(async () => {
  db = await testDb();
  await db.insert(events).values({ id: "g1", homeTeam: "Utah Jazz", awayTeam: "Milwaukee Bucks", commenceTime: new Date("2026-12-06T22:00:00Z") });
});

describe("checkSelections", () => {
  it("accepts teams of the game and Over/Under", async () => {
    expect(
      await checkSelections(db, [
        { eventId: "g1", market: "h2h", selection: "Utah Jazz" },
        { eventId: "g1", market: "spreads", selection: "Milwaukee Bucks" },
        { eventId: "g1", market: "totals", selection: "Under" },
      ]),
    ).toEqual({});
  });
  it("rejects a team that is not in the game", async () =>
    expect(await checkSelections(db, [{ eventId: "g1", market: "h2h", selection: "Miami Heat" }])).toHaveProperty("legs.0"));
  it("rejects Over/Under on a moneyline", async () =>
    expect(await checkSelections(db, [{ eventId: "g1", market: "h2h", selection: "Over" }])).toHaveProperty("legs.0"));
  it("rejects an unknown game", async () =>
    expect(await checkSelections(db, [{ eventId: "nope", market: "h2h", selection: "Utah Jazz" }])).toHaveProperty("legs.0"));
});
