import { join } from "node:path";

const MIGRATIONS = join(process.cwd(), "db/migrations");

/** Apply pending migrations to Neon (postgres URL) or a local `pglite:<dir>` database. */
export async function runMigrations(url: string): Promise<void> {
  if (url.startsWith("pglite:")) {
    const [{ PGlite }, { drizzle }, { migrate }] = await Promise.all([
      import("@electric-sql/pglite"),
      import("drizzle-orm/pglite"),
      import("drizzle-orm/pglite/migrator"),
    ]);
    const client = new PGlite(url.slice("pglite:".length));
    await migrate(drizzle(client), { migrationsFolder: MIGRATIONS });
    await client.close();
    return;
  }
  const [{ neon }, { drizzle }, { migrate }] = await Promise.all([
    import("@neondatabase/serverless"),
    import("drizzle-orm/neon-http"),
    import("drizzle-orm/neon-http/migrator"),
  ]);
  await migrate(drizzle(neon(url)), { migrationsFolder: MIGRATIONS });
}
