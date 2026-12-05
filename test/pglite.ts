import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import type { AnyDb } from "@/db/client";
import * as schema from "@/db/schema";

export async function applyMigrations(client: PGlite): Promise<void> {
  const dir = join(process.cwd(), "db/migrations");
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
    for (const stmt of readFileSync(join(dir, file), "utf8").split("--> statement-breakpoint")) {
      if (stmt.trim()) await client.exec(stmt);
    }
  }
}

/** Fresh in-memory Postgres with all migrations applied. */
export async function testDb(): Promise<AnyDb> {
  const client = new PGlite();
  await applyMigrations(client);
  return drizzle(client, { schema }) as unknown as AnyDb;
}
