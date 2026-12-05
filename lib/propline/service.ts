import { proplineGet } from "./client";
import { normalizeOdds, normalizeScores } from "./normalize";
import { nextUtcMidnight, ODDS_TTL_MS, quotaDecision, SCORES_TTL_MS, utcMidnight } from "./quota";
import type { ApiEvent, ApiScore, EventRow, OddsRow } from "./types";

export type Endpoint = "odds" | "scores";

export type CallLog = {
  endpoint: Endpoint;
  calledAt: Date;
  httpStatus: number | null;
  dailyUsed: number | null;
  dailyRemaining: number | null;
  error: string | null;
};

export interface ProplineRepo {
  lastCall(endpoint: Endpoint): Promise<CallLog | null>;
  /** Last call that returned 2xx and was stored without error. */
  lastSuccessAt(endpoint: Endpoint): Promise<Date | null>;
  /** Latest known X-Daily-Remaining since `since` (calls that failed carry none). */
  lastRemainingSince(since: Date): Promise<number | null>;
  callsSince(since: Date): Promise<number>;
  logCall(row: CallLog): Promise<void>;
  /** Take a short lease so two page loads cannot both call the API. */
  tryLock(endpoint: Endpoint, until: Date, now: Date): Promise<boolean>;
  releaseLock(endpoint: Endpoint): Promise<void>;
  saveOdds(data: { events: EventRow[]; odds: OddsRow[] }, fetchedAt: Date): Promise<void>;
  /** Latest odds for events starting at or after `since`. */
  loadOdds(since: Date): Promise<{ events: EventRow[]; odds: OddsRow[] }>;
  saveScores(rows: EventRow[]): Promise<void>;
}

export type Notice = "blocked" | "error" | null;
export type Quota = { used: number; remaining: number | null };

export const ODDS_PATH = "/v1/sports/basketball_nba/odds";
export const ODDS_PARAMS = { markets: "h2h,spreads,totals", bookmakers: "tippmix" };
export const SCORES_PATH = "/v1/sports/basketball_nba/scores";
/** Regular scores window; the first call ever loads SEED_DAYS to seed the rating model. */
export const SCORES_DAYS = "3";
export const SEED_DAYS = "30";

const LOCK_MS = 30_000;
const KEEP_STARTED_MS = 6 * 60 * 60_000;

export function createProplineService(deps: { repo: ProplineRepo; fetcher: typeof fetch; apiKey: string; now: () => Date }) {
  const { repo, fetcher, apiKey } = deps;

  /** Most recent call today (UTC) on any endpoint; it carries the freshest quota headers. */
  async function latestCallToday(since: Date): Promise<CallLog | undefined> {
    const calls = await Promise.all([repo.lastCall("odds"), repo.lastCall("scores")]);
    return calls
      .filter((c): c is CallLog => !!c && c.calledAt >= since)
      .sort((a, b) => b.calledAt.getTime() - a.calledAt.getTime())[0];
  }

  async function quota(now: Date): Promise<Quota> {
    const since = utcMidnight(now);
    const own = await repo.callsSince(since);
    const latest = await latestCallToday(since);
    return { used: Math.max(own, latest?.dailyUsed ?? 0), remaining: latest?.dailyRemaining ?? null };
  }

  /** Shared call-or-cache flow. Returns whether fresh data was stored and any notice. */
  async function refresh<T>(
    endpoint: Endpoint,
    ttlMs: number,
    force: boolean,
    path: string,
    params: Record<string, string>,
    store: (body: T, at: Date) => Promise<void>,
  ): Promise<{ called: boolean; notice: Notice }> {
    const now = deps.now();
    const since = utcMidnight(now);
    const decide = async () =>
      quotaDecision({
        callsSinceUtcMidnight: await repo.callsSince(since),
        lastRemaining: await repo.lastRemainingSince(since),
        lastCallAt: (await repo.lastCall(endpoint))?.calledAt ?? null,
        ttlMs,
        force,
        now,
      });
    const decision = await decide();
    if (decision === "blocked") return { called: false, notice: "blocked" };
    if (decision === "use-cache") return { called: false, notice: null };
    if (!(await repo.tryLock(endpoint, new Date(now.getTime() + LOCK_MS), now))) return { called: false, notice: null };
    try {
      // Another request may have fetched between our check and the lease.
      const recheck = await decide();
      if (recheck !== "call") return { called: false, notice: recheck === "blocked" ? "blocked" : null };

      const res = await proplineGet<T>(path, params, apiKey, fetcher);
      let error = res.ok ? null : res.error;
      if (res.ok) {
        try {
          await store(res.body, now);
        } catch (err) {
          error = `store failed: ${err instanceof Error ? err.message : String(err)}`;
        }
      }
      // Logged after storing, so a call only counts as a success once its data is saved.
      await repo.logCall({ endpoint, calledAt: now, httpStatus: res.status, dailyUsed: res.dailyUsed, dailyRemaining: res.dailyRemaining, error });
      return error === null ? { called: true, notice: null } : { called: false, notice: "error" };
    } finally {
      await repo.releaseLock(endpoint);
    }
  }

  return {
    async getOdds({ force }: { force: boolean }) {
      const { called, notice } = await refresh<ApiEvent[]>("odds", ODDS_TTL_MS, force, ODDS_PATH, ODDS_PARAMS, (body, at) =>
        repo.saveOdds(normalizeOdds(body), at),
      );
      const now = deps.now();
      const data = await repo.loadOdds(new Date(now.getTime() - KEEP_STARTED_MS));
      return {
        data,
        fetchedAt: await repo.lastSuccessAt("odds"),
        source: called ? ("api" as const) : ("cache" as const),
        notice,
        quota: await quota(now),
      };
    },

    async getScores() {
      const seeded = (await repo.lastSuccessAt("scores")) !== null;
      const params = { days_from: seeded ? SCORES_DAYS : SEED_DAYS };
      const { called, notice } = await refresh<ApiScore[]>("scores", SCORES_TTL_MS, false, SCORES_PATH, params, (body) =>
        repo.saveScores(normalizeScores(body)),
      );
      return { fetchedAt: await repo.lastSuccessAt("scores"), source: called ? ("api" as const) : ("cache" as const), notice };
    },

    async getQuota() {
      const now = deps.now();
      return { ...(await quota(now)), resetsAt: nextUtcMidnight(now) };
    },
  };
}

export type ProplineService = ReturnType<typeof createProplineService>;
