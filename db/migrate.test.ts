import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { describe, expect, it } from "vitest";
import { runMigrations } from "./migrate";

describe("runMigrations", () => {
  it("creates every table on an empty database and is safe to run twice", async () => {
    const dir = mkdtempSync(join(tmpdir(), "bb-migrate-"));
    const url = `pglite:${dir}`;
    await runMigrations(url);
    await runMigrations(url);
    const client = new PGlite(dir);
    const { rows } = await client.query<{ table_name: string }>(
      "select table_name from information_schema.tables where table_schema = 'public' order by table_name",
    );
    await client.close();
    expect(rows.map((r) => r.table_name)).toEqual([
      "api_calls", "bet_legs", "bets", "events", "fetch_locks", "model_predictions", "odds_snapshots", "settings",
    ]);
  });
});
