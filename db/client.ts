import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";

/** Any Postgres driver with our schema (Neon in production, PGlite locally and in tests). */
export type AnyDb = PgDatabase<PgQueryResultHKT, typeof schema>;

let instance: Promise<AnyDb> | null = null;

/**
 * Lazily connect so builds and tests run without DATABASE_URL.
 * `pglite:<dir>` opens an embedded Postgres for local checks (see scripts/dev-seed.ts).
 */
export function getDb(): Promise<AnyDb> {
  instance ??= (async () => {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set");
    if (url.startsWith("pglite:")) {
      const [{ PGlite }, { drizzle: drizzlePglite }] = await Promise.all([
        import("@electric-sql/pglite"),
        import("drizzle-orm/pglite"),
      ]);
      return drizzlePglite(new PGlite(url.slice("pglite:".length)), { schema }) as unknown as AnyDb;
    }
    return drizzle(neon(url), { schema }) as unknown as AnyDb;
  })();
  return instance;
}
