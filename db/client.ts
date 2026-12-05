import { neon } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";

export type Db = NeonHttpDatabase<typeof schema>;
/** Any Postgres driver with our schema (Neon in production, PGlite in tests). */
export type AnyDb = PgDatabase<PgQueryResultHKT, typeof schema>;

let instance: Db | null = null;

/** Lazily connect so builds and tests run without DATABASE_URL. */
export function getDb(): Db {
  if (!instance) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set");
    instance = drizzle(neon(url), { schema });
  }
  return instance;
}
