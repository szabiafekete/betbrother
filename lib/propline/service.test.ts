import { beforeEach, describe, expect, it, vi } from "vitest";
import oddsFixture from "./__fixtures__/odds.json";
import scoresFixture from "./__fixtures__/scores.json";
import { changedRows } from "./normalize";
import { createProplineService, type CallLog, type Endpoint, type ProplineRepo } from "./service";
import type { EventRow, OddsRow } from "./types";

class MemoryRepo implements ProplineRepo {
  calls: CallLog[] = [];
  events = new Map<string, EventRow>();
  odds: OddsRow[] = [];
  locks = new Map<Endpoint, Date>();
  failNextSave = false;
  /** Runs after a lease is granted, to simulate another request finishing in between. */
  onLock: (() => void) | null = null;

  async lastCall(endpoint: Endpoint) {
    const mine = this.calls.filter((c) => c.endpoint === endpoint);
    return mine.at(-1) ?? null;
  }
  async lastSuccessAt(endpoint: Endpoint) {
    const ok = this.calls.filter((c) => c.endpoint === endpoint && c.httpStatus === 200 && c.error === null);
    return ok.at(-1)?.calledAt ?? null;
  }
  async lastRemainingSince(since: Date) {
    const known = this.calls.filter((c) => c.calledAt >= since && c.dailyRemaining !== null);
    return known.at(-1)?.dailyRemaining ?? null;
  }
  async callsSince(since: Date) {
    return this.calls.filter((c) => c.calledAt >= since).length;
  }
  async logCall(row: CallLog) {
    this.calls.push(row);
  }
  async tryLock(endpoint: Endpoint, until: Date, now: Date) {
    const held = this.locks.get(endpoint);
    if (held && held > now) return false;
    this.locks.set(endpoint, until);
    this.onLock?.();
    return true;
  }
  async releaseLock(endpoint: Endpoint) {
    this.locks.delete(endpoint);
  }
  async saveOdds(data: { events: EventRow[]; odds: OddsRow[] }) {
    if (this.failNextSave) {
      this.failNextSave = false;
      throw new Error("db down");
    }
    for (const e of data.events) this.events.set(e.id, { ...this.events.get(e.id), ...e });
    this.odds.push(...changedRows(this.odds, data.odds));
  }
  async loadOdds(since: Date) {
    const events = [...this.events.values()].filter((e) => e.commenceTime >= since);
    const ids = new Set(events.map((e) => e.id));
    return { events, odds: this.odds.filter((o) => ids.has(o.eventId)) };
  }
  async saveScores(rows: EventRow[]) {
    if (this.failNextSave) {
      this.failNextSave = false;
      throw new Error("db down");
    }
    for (const e of rows) this.events.set(e.id, e);
  }
}

const json = (body: unknown, status = 200, used = 5, remaining = 995) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "x-daily-used": String(used), "x-daily-remaining": String(remaining) },
  });

const MIN = 60_000;
let clock: Date;
let repo: MemoryRepo;
let fetcher: ReturnType<typeof vi.fn<typeof fetch>>;
const service = () => createProplineService({ repo, fetcher, apiKey: "test-key", now: () => clock });
const advance = (ms: number) => (clock = new Date(clock.getTime() + ms));

beforeEach(() => {
  clock = new Date("2026-12-05T21:00:00Z");
  repo = new MemoryRepo();
  fetcher = vi.fn<typeof fetch>();
});

describe("getOdds", () => {
  it("calls the API once and stores decimal odds", async () => {
    fetcher.mockResolvedValueOnce(json(oddsFixture));
    const r = await service().getOdds({ force: false });
    expect(r.source).toBe("api");
    expect(r.notice).toBeNull();
    expect(r.data.events).toHaveLength(2);
    expect(r.data.odds.every((o) => o.priceDecimal > 1)).toBe(true);
    expect(r.quota).toEqual({ used: 5, remaining: 995 });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("sends the key in the X-API-Key header, not the URL", async () => {
    fetcher.mockResolvedValueOnce(json(oddsFixture));
    await service().getOdds({ force: false });
    const [url, init] = fetcher.mock.calls[0];
    expect(String(url)).toBe(
      "https://api.prop-line.com/v1/sports/basketball_nba/odds?markets=h2h%2Cspreads%2Ctotals&bookmakers=tippmix",
    );
    expect(new Headers(init?.headers).get("x-api-key")).toBe("test-key");
  });

  it("serves the cache for 10 minutes", async () => {
    fetcher.mockResolvedValueOnce(json(oddsFixture));
    await service().getOdds({ force: false });
    advance(9 * MIN);
    const r = await service().getOdds({ force: false });
    expect(r.source).toBe("cache");
    expect(r.fetchedAt).toEqual(new Date("2026-12-05T21:00:00Z"));
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it.each([429, 500])("falls back to the cache on HTTP %i without retrying", async (status) => {
    fetcher.mockResolvedValueOnce(json(oddsFixture));
    await service().getOdds({ force: false });
    advance(20 * MIN);
    fetcher.mockResolvedValueOnce(json({ error: "nope" }, status));
    const r = await service().getOdds({ force: false });
    expect(r.source).toBe("cache");
    expect(r.notice).toBe("error");
    expect(r.fetchedAt).toEqual(new Date("2026-12-05T21:00:00Z"));
    expect(r.data.events).toHaveLength(2);
    expect(repo.calls.at(-1)).toMatchObject({ endpoint: "odds", httpStatus: status });
    advance(1 * MIN);
    await service().getOdds({ force: false });
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("keeps the previous odds when storing new odds fails", async () => {
    fetcher.mockResolvedValueOnce(json(oddsFixture));
    await service().getOdds({ force: false });
    advance(20 * MIN);
    repo.failNextSave = true;
    fetcher.mockResolvedValueOnce(json(oddsFixture));
    const r = await service().getOdds({ force: false });
    expect(r.notice).toBe("error");
    expect(r.fetchedAt).toEqual(new Date("2026-12-05T21:00:00Z"));
    expect(r.data.odds.length).toBeGreaterThan(0);
    expect(repo.calls.at(-1)).toMatchObject({ httpStatus: 200, error: "store failed: db down" });
  });

  it("does not call again when another request fetched while it waited for the lease", async () => {
    repo.onLock = () => {
      repo.onLock = null;
      repo.calls.push({ endpoint: "odds", calledAt: clock, httpStatus: 200, dailyUsed: 3, dailyRemaining: 997, error: null });
    };
    await service().getOdds({ force: false });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("keeps the remaining-count stop after a failed call", async () => {
    repo.calls.push({ endpoint: "scores", calledAt: new Date("2026-12-05T10:00:00Z"), httpStatus: 200, dailyUsed: 950, dailyRemaining: 50, error: null });
    repo.calls.push({ endpoint: "odds", calledAt: new Date("2026-12-05T20:00:00Z"), httpStatus: null, dailyUsed: null, dailyRemaining: null, error: "fetch failed" });
    const r = await service().getOdds({ force: false });
    expect(r.notice).toBe("blocked");
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("logs a network error and serves the cache", async () => {
    fetcher.mockRejectedValueOnce(new TypeError("fetch failed"));
    const r = await service().getOdds({ force: false });
    expect(r.source).toBe("cache");
    expect(r.notice).toBe("error");
    expect(r.fetchedAt).toBeNull();
    expect(repo.calls).toHaveLength(1);
    expect(repo.calls[0]).toMatchObject({ httpStatus: null, error: "fetch failed" });
  });

  it("does not call when the daily budget is used up", async () => {
    for (let i = 0; i < 900; i++) repo.calls.push({ endpoint: "scores", calledAt: new Date("2026-12-05T01:00:00Z"), httpStatus: 200, dailyUsed: i + 1, dailyRemaining: 999 - i, error: null });
    const r = await service().getOdds({ force: false });
    expect(r.notice).toBe("blocked");
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("ignores yesterday's remaining count after the UTC reset", async () => {
    repo.calls.push({ endpoint: "odds", calledAt: new Date("2026-12-04T23:00:00Z"), httpStatus: 200, dailyUsed: 950, dailyRemaining: 50, error: null });
    fetcher.mockResolvedValueOnce(json(oddsFixture, 200, 1, 999));
    const r = await service().getOdds({ force: false });
    expect(r.source).toBe("api");
  });

  it("does not call while another request holds the lock", async () => {
    repo.locks.set("odds", new Date(clock.getTime() + 30_000));
    const r = await service().getOdds({ force: false });
    expect(r.source).toBe("cache");
    expect(fetcher).not.toHaveBeenCalled();
  });
});

describe("getScores", () => {
  it("seeds 30 days again if storing the first results failed", async () => {
    repo.failNextSave = true;
    fetcher.mockResolvedValueOnce(json(scoresFixture));
    await service().getScores();
    advance(6 * 60 * MIN + 1);
    fetcher.mockResolvedValueOnce(json(scoresFixture));
    await service().getScores();
    expect(String(fetcher.mock.calls[1][0])).toContain("days_from=30");
  });

  it("loads 30 days of results on the first call, then 3", async () => {
    fetcher.mockResolvedValueOnce(json(scoresFixture));
    await service().getScores();
    advance(6 * 60 * MIN + 1);
    fetcher.mockResolvedValueOnce(json(scoresFixture));
    await service().getScores();
    expect(String(fetcher.mock.calls[0][0])).toContain("days_from=30");
    expect(String(fetcher.mock.calls[1][0])).toContain("days_from=3");
    expect(String(fetcher.mock.calls[1][0])).not.toContain("days_from=30");
  });

  it("stores final scores and caches for 6 hours", async () => {
    fetcher.mockResolvedValueOnce(json(scoresFixture));
    const first = await service().getScores();
    expect(first.source).toBe("api");
    expect([...repo.events.values()].filter((e) => e.completed)).toHaveLength(3);
    advance(5 * 60 * MIN);
    expect((await service().getScores()).source).toBe("cache");
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});

describe("getQuota", () => {
  it("reports today's usage and the next reset", async () => {
    fetcher.mockResolvedValueOnce(json(oddsFixture, 200, 7, 993));
    await service().getOdds({ force: false });
    expect(await service().getQuota()).toEqual({ used: 7, remaining: 993, resetsAt: new Date("2026-12-06T00:00:00Z") });
  });
});
