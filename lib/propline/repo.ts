import { and, asc, between, count, desc, eq, gte, inArray, isNotNull, isNull, lte, sql } from "drizzle-orm";
import type { AnyDb } from "@/db/client";
import { apiCalls, events, fetchLocks, oddsSnapshots } from "@/db/schema";
import { changedRows, oddsKey } from "./normalize";
import type { CallLog, Endpoint, ProplineRepo } from "./service";
import type { EventRow, OddsRow } from "./types";

const toEventRow = (r: typeof events.$inferSelect): EventRow => ({
  id: r.id,
  homeTeam: r.homeTeam,
  awayTeam: r.awayTeam,
  commenceTime: r.commenceTime,
  completed: r.completed,
  homeScore: r.homeScore,
  awayScore: r.awayScore,
});

export class DrizzleProplineRepo implements ProplineRepo {
  constructor(private readonly db: AnyDb) {}

  async lastCall(endpoint: Endpoint): Promise<CallLog | null> {
    const [row] = await this.db
      .select()
      .from(apiCalls)
      .where(eq(apiCalls.endpoint, endpoint))
      .orderBy(desc(apiCalls.calledAt), desc(apiCalls.id))
      .limit(1);
    if (!row) return null;
    return {
      endpoint,
      calledAt: row.calledAt,
      httpStatus: row.httpStatus,
      dailyUsed: row.dailyUsed,
      dailyRemaining: row.dailyRemaining,
      error: row.error,
    };
  }

  async lastSuccessAt(endpoint: Endpoint): Promise<Date | null> {
    const [row] = await this.db
      .select({ calledAt: apiCalls.calledAt })
      .from(apiCalls)
      .where(and(eq(apiCalls.endpoint, endpoint), between(apiCalls.httpStatus, 200, 299), isNull(apiCalls.error)))
      .orderBy(desc(apiCalls.calledAt))
      .limit(1);
    return row?.calledAt ?? null;
  }

  async lastRemainingSince(since: Date): Promise<number | null> {
    const [row] = await this.db
      .select({ remaining: apiCalls.dailyRemaining })
      .from(apiCalls)
      .where(and(gte(apiCalls.calledAt, since), isNotNull(apiCalls.dailyRemaining)))
      .orderBy(desc(apiCalls.calledAt), desc(apiCalls.id))
      .limit(1);
    return row?.remaining ?? null;
  }

  async callsSince(since: Date): Promise<number> {
    const [row] = await this.db.select({ n: count() }).from(apiCalls).where(gte(apiCalls.calledAt, since));
    return row?.n ?? 0;
  }

  async logCall(row: CallLog): Promise<void> {
    await this.db.insert(apiCalls).values(row);
  }

  async tryLock(endpoint: Endpoint, until: Date, now: Date): Promise<boolean> {
    const rows = await this.db
      .insert(fetchLocks)
      .values({ endpoint, lockedUntil: until })
      .onConflictDoUpdate({ target: fetchLocks.endpoint, set: { lockedUntil: until }, setWhere: lte(fetchLocks.lockedUntil, now) })
      .returning({ endpoint: fetchLocks.endpoint });
    return rows.length > 0;
  }

  async releaseLock(endpoint: Endpoint): Promise<void> {
    await this.db.delete(fetchLocks).where(eq(fetchLocks.endpoint, endpoint));
  }

  /** Latest snapshot row per outcome for the given events. */
  private async latestRows(eventIds: string[]) {
    if (eventIds.length === 0) return [];
    const s = oddsSnapshots;
    return this.db
      .selectDistinctOn([s.eventId, s.bookmaker, s.market, s.outcome, s.point])
      .from(s)
      .where(inArray(s.eventId, eventIds))
      .orderBy(asc(s.eventId), asc(s.bookmaker), asc(s.market), asc(s.outcome), asc(s.point), desc(s.fetchedAt), desc(s.id));
  }

  async saveOdds(data: { events: EventRow[]; odds: OddsRow[] }, fetchedAt: Date): Promise<void> {
    for (const e of data.events) {
      await this.db
        .insert(events)
        .values({ id: e.id, homeTeam: e.homeTeam, awayTeam: e.awayTeam, commenceTime: e.commenceTime, updatedAt: fetchedAt })
        .onConflictDoUpdate({
          target: events.id,
          set: { homeTeam: e.homeTeam, awayTeam: e.awayTeam, commenceTime: e.commenceTime, updatedAt: fetchedAt },
        });
    }
    const latest = await this.latestRows(data.events.map((e) => e.id));
    const prev: OddsRow[] = latest.map(({ eventId, bookmaker, market, outcome, point, priceDecimal }) => ({
      eventId, bookmaker, market, outcome, point, priceDecimal,
    }));
    const changed = changedRows(prev, data.odds);
    if (changed.length) {
      await this.db.insert(oddsSnapshots).values(changed.map((r) => ({ ...r, fetchedAt, lastSeenAt: fetchedAt })));
    }
    const changedKeys = new Set(changed.map(oddsKey));
    const nextKeys = new Set(data.odds.map(oddsKey));
    const stillSeen = latest.filter((r) => nextKeys.has(oddsKey(r)) && !changedKeys.has(oddsKey(r))).map((r) => r.id);
    if (stillSeen.length) {
      await this.db.update(oddsSnapshots).set({ lastSeenAt: fetchedAt }).where(inArray(oddsSnapshots.id, stillSeen));
    }
  }

  async loadOdds(since: Date): Promise<{ events: EventRow[]; odds: OddsRow[] }> {
    const eventRows = (await this.db.select().from(events).where(gte(events.commenceTime, since)).orderBy(asc(events.commenceTime))).map(toEventRow);
    const lastSuccess = await this.lastSuccessAt("odds");
    if (!lastSuccess) return { events: eventRows, odds: [] };
    const latest = await this.latestRows(eventRows.map((e) => e.id));
    const odds = latest
      .filter((r) => r.lastSeenAt.getTime() >= lastSuccess.getTime())
      .map(({ eventId, bookmaker, market, outcome, point, priceDecimal }) => ({ eventId, bookmaker, market, outcome, point, priceDecimal }));
    return { events: eventRows, odds };
  }

  async saveScores(rows: EventRow[]): Promise<void> {
    for (const e of rows) {
      await this.db
        .insert(events)
        .values({ ...e, updatedAt: sql`now()` })
        .onConflictDoUpdate({
          target: events.id,
          set: {
            homeTeam: e.homeTeam,
            awayTeam: e.awayTeam,
            commenceTime: e.commenceTime,
            completed: e.completed,
            homeScore: e.homeScore,
            awayScore: e.awayScore,
            updatedAt: sql`now()`,
          },
        });
    }
  }

}
