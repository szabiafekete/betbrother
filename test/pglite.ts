import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import type { AnyDb } from "@/db/client";
import * as schema from "@/db/schema";

/** Fresh in-memory Postgres with all migrations applied. */
export async function testDb(): Promise<AnyDb> {
  const client = new PGlite();
  const dir = join(process.cwd(), "db/migrations");
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
    for (const stmt of readFileSync(join(dir, file), "utf8").split("--> statement-breakpoint")) {
      if (stmt.trim()) await client.exec(stmt);
    }
  }
  return drizzle(client, { schema }) as unknown as AnyDb;
}
