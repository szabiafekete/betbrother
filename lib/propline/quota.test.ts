import { describe, expect, it } from "vitest";
import { nextUtcMidnight, quotaDecision, utcMidnight } from "./quota";

const now = new Date("2026-12-05T21:00:00Z");
const ago = (ms: number) => new Date(now.getTime() - ms);
const MIN = 60_000;
const base = { callsSinceUtcMidnight: 10, lastRemaining: 990, lastCallAt: ago(20 * MIN), ttlMs: 10 * MIN, force: false, now };

describe("quotaDecision", () => {
  it("uses the cache while it is fresh", () => expect(quotaDecision({ ...base, lastCallAt: ago(5 * MIN) })).toBe("use-cache"));
  it("calls once the cache is stale", () => expect(quotaDecision(base)).toBe("call"));
  it("calls when there was never a call", () => expect(quotaDecision({ ...base, lastCallAt: null, lastRemaining: null })).toBe("call"));
  it("blocks at 900 own calls today", () => expect(quotaDecision({ ...base, callsSinceUtcMidnight: 900 })).toBe("blocked"));
  it("blocks when fewer than 100 requests remain", () => expect(quotaDecision({ ...base, lastRemaining: 99 })).toBe("blocked"));
  it("allows exactly 100 remaining", () => expect(quotaDecision({ ...base, lastRemaining: 100 })).toBe("call"));
  it("ignores a forced refresh within 2 minutes", () =>
    expect(quotaDecision({ ...base, lastCallAt: ago(90_000), force: true })).toBe("use-cache"));
  it("honours a forced refresh after 2 minutes", () =>
    expect(quotaDecision({ ...base, lastCallAt: ago(3 * MIN), force: true })).toBe("call"));
  it("still blocks a forced refresh over quota", () =>
    expect(quotaDecision({ ...base, lastCallAt: ago(3 * MIN), force: true, callsSinceUtcMidnight: 950 })).toBe("blocked"));
});

describe("UTC day boundaries", () => {
  it("finds the start of the UTC day", () => expect(utcMidnight(now).toISOString()).toBe("2026-12-05T00:00:00.000Z"));
  it("finds the next reset", () => expect(nextUtcMidnight(now).toISOString()).toBe("2026-12-06T00:00:00.000Z"));
});
