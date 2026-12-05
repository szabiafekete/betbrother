/**
 * Local check data: `DATABASE_URL=pglite:./.pglite npx tsx scripts/dev-seed.ts`.
 * Writes the sample slate, synthetic past results and a just-now API log entry, so the
 * app serves this data for 10 minutes without calling PropLine.
 */
import { rmSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import * as schema from "@/db/schema";
import { apiCalls, events, oddsSnapshots } from "@/db/schema";
import { sampleEvents, sampleOdds, sampleRatings } from "@/lib/demo/sample";
import { applyMigrations } from "@/test/pglite";

const url = process.env.DATABASE_URL ?? "";
if (!url.startsWith("pglite:")) throw new Error("Set DATABASE_URL=pglite:<dir>");
const dir = url.slice("pglite:".length);

async function main() {
  rmSync(dir, { recursive: true, force: true });
  const client = new PGlite(dir);
  await applyMigrations(client);
  const db = drizzle(client, { schema });
  const now = new Date();

  const upcoming = sampleEvents().filter((e) => !e.completed);
  await db.insert(events).values(upcoming);

  // Synthetic history: 20 rounds between the sample teams, scored from the sample ratings.
  const ratings = sampleRatings();
  const teams = Object.keys(ratings.teams);
  const noise = [7, -4, 11, -9, 2, -13, 5, 0, -6, 9, -2, 14, -8, 3, -11, 6];
  const past: (typeof events.$inferInsert)[] = [];
  for (let round = 0; round < 20; round++) {
    for (let i = 0; i < teams.length / 2; i++) {
      const home = teams[(i + round) % teams.length];
      const away = teams[(teams.length - 1 - i + round * 3) % teams.length];
      if (home === away) continue;
      const diff = 2 + ratings.teams[home].att - ratings.teams[away].att + noise[(round * 7 + i) % noise.length];
      const at = new Date(now.getTime() - (21 - round) * 2 * 86_400_000);
      past.push({
        id: `seed-${round}-${i}`, homeTeam: home, awayTeam: away, commenceTime: at, completed: true,
        homeScore: Math.round(112.4 + diff / 2), awayScore: Math.round(112.4 - diff / 2),
      });
    }
  }
  await db.insert(events).values(past);

  const earlier = new Date(now.getTime() - 3 * 3_600_000);
  const rows = sampleOdds();
  await db.insert(oddsSnapshots).values([
    // An earlier, slightly different price for the first game shows line movement.
    ...rows.slice(0, 2).map((r) => ({ ...r, priceDecimal: r.priceDecimal + 0.06, fetchedAt: earlier, lastSeenAt: earlier })),
    ...rows.map((r) => ({ ...r, fetchedAt: now, lastSeenAt: now })),
  ]);
  await db.insert(apiCalls).values([
    { endpoint: "odds", calledAt: now, httpStatus: 200, dailyUsed: 4, dailyRemaining: 996 },
    { endpoint: "scores", calledAt: now, httpStatus: 200, dailyUsed: 4, dailyRemaining: 996 },
  ]);
  await client.close();
  console.log(`seeded ${upcoming.length} upcoming and ${past.length} past games into ${dir}`);
}

main();
