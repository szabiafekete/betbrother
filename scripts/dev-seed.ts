/**
 * Local check data: `DATABASE_URL=pglite:./.pglite npx tsx scripts/dev-seed.ts`.
 * Writes the sample slate, synthetic past results and a just-now API log entry, so the
 * app serves this data for 10 minutes without calling PropLine.
 */
import { rmSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import * as schema from "@/db/schema";
import type { AnyDb } from "@/db/client";
import { apiCalls, events, modelPredictions, oddsSnapshots } from "@/db/schema";
import { insertBet } from "@/lib/bets/repo";
import { settlePending } from "@/lib/bets/settle";
import { normalCdf } from "@/lib/math/models";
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

  // Move the sample slate so its first game starts two hours from now.
  const sample = sampleEvents();
  const first = Math.min(...sample.filter((e) => !e.completed).map((e) => e.commenceTime.getTime()));
  const shift = now.getTime() + 2 * 3_600_000 - first;
  const moved = (d: Date) => new Date(d.getTime() + shift);
  const upcoming = [
    ...sample.filter((e) => !e.completed).map((e) => ({ ...e, commenceTime: moved(e.commenceTime) })),
    // Two teams with no results yet: the slate marks this game "kevés adat".
    { id: "seed-new", homeTeam: "Charlotte Hornets", awayTeam: "Toronto Raptors", commenceTime: new Date(now.getTime() + 5 * 3_600_000), completed: false, homeScore: null, awayScore: null },
  ];
  await db.insert(events).values(upcoming);
  // Boston played the night before its game: back-to-back.
  const b2b = sample.find((e) => e.id === "past-bos-b2b")!;
  await db.insert(events).values({ ...b2b, awayTeam: "Miami Heat", commenceTime: moved(b2b.commenceTime) });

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
  const rows = [
    ...sampleOdds(),
    { eventId: "seed-new", bookmaker: "tippmix", market: "h2h" as const, outcome: "Charlotte Hornets", point: null, priceDecimal: 1.95 },
    { eventId: "seed-new", bookmaker: "tippmix", market: "h2h" as const, outcome: "Toronto Raptors", point: null, priceDecimal: 1.78 },
  ];
  await db.insert(oddsSnapshots).values([
    // An earlier, slightly different price for the first game shows line movement.
    ...rows.slice(0, 2).map((r) => ({ ...r, priceDecimal: r.priceDecimal + 0.06, fetchedAt: earlier, lastSeenAt: earlier })),
    ...rows.map((r) => ({ ...r, fetchedAt: now, lastSeenAt: now })),
  ]);
  await db.insert(apiCalls).values([
    { endpoint: "odds", calledAt: now, httpStatus: 200, dailyUsed: 4, dailyRemaining: 996 },
    { endpoint: "scores", calledAt: now, httpStatus: 200, dailyUsed: 4, dailyRemaining: 996 },
  ]);
  // Stored predictions for past games, and a few weeks of settled bets on them.
  const anyDb = db as unknown as AnyDb;
  await db.insert(modelPredictions).values(
    past.map((g) => {
      const margin = 2 + ratings.teams[g.homeTeam].att - ratings.teams[g.awayTeam].att;
      return { eventId: g.id as string, computedAt: g.commenceTime as Date, homeWinProb: normalCdf(margin / 12), expectedMargin: margin, expectedTotal: 224.8 };
    }),
  );
  const strategies = ["value", "kelly", "flat", "value", "handicap", "flat"] as const;
  for (let k = 0; k < 24; k++) {
    const g = past[(k * 7) % past.length];
    const home = k % 3 !== 0;
    const odds = Math.round((1.5 + ((k * 37) % 90) / 100) * 100) / 100;
    await insertBet(anyDb, {
      stake: 1000 + ((k * 300) % 1500),
      strategy: strategies[k % strategies.length],
      note: null,
      legs: [{ eventId: g.id as string, market: "h2h", selection: home ? (g.homeTeam as string) : (g.awayTeam as string), point: null, oddsDecimal: odds, fairProbAtBet: 1 / odds + 0.02, evAtBet: 0.02 * odds }],
    });
  }
  await settlePending(anyDb, now);
  // One open bet on tonight's first game, so the slate shows a "Rögzítve" pick.
  await insertBet(anyDb, {
    stake: 1500, strategy: "value", note: null,
    legs: [{ eventId: "919107", market: "h2h", selection: "Detroit Pistons", point: null, oddsDecimal: 2.48, fairProbAtBet: 0.43, evAtBet: 0.066 }],
  });
  await client.close();
  console.log(`seeded ${upcoming.length} upcoming and ${past.length} past games into ${dir}`);
}

main();
