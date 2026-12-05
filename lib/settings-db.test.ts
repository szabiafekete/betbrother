import { describe, expect, it } from "vitest";
import { testDb } from "@/test/pglite";
import { DEFAULT_SETTINGS, getSettings, saveSettings } from "./settings";

describe("saveSettings", () => {
  it("stores settings and reads them back, overwriting the single row", async () => {
    const db = await testDb();
    expect(await getSettings(db)).toEqual(DEFAULT_SETTINGS);
    await saveSettings(db, { ...DEFAULT_SETTINGS, bankroll: 50000 });
    await saveSettings(db, { ...DEFAULT_SETTINGS, bankroll: 80000, devigMethod: "power" });
    expect(await getSettings(db)).toEqual({ ...DEFAULT_SETTINGS, bankroll: 80000, devigMethod: "power" });
  });
});
