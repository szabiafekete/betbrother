export const DAILY_SOFT_LIMIT = 900;
export const MIN_REMAINING = 100;
export const FORCE_MIN_INTERVAL_MS = 2 * 60_000;
export const ODDS_TTL_MS = 10 * 60_000;
export const SCORES_TTL_MS = 6 * 60 * 60_000;

export type QuotaDecision = "use-cache" | "call" | "blocked";

/**
 * Decide whether to call PropLine. `lastCallAt` is the last attempt for this
 * endpoint, successful or not, so a failing API is not retried on every page load.
 */
export function quotaDecision(input: {
  callsSinceUtcMidnight: number;
  lastRemaining: number | null;
  lastCallAt: Date | null;
  ttlMs: number;
  force: boolean;
  now: Date;
}): QuotaDecision {
  const { callsSinceUtcMidnight, lastRemaining, lastCallAt, ttlMs, force, now } = input;
  if (lastCallAt) {
    const age = now.getTime() - lastCallAt.getTime();
    if (age < (force ? FORCE_MIN_INTERVAL_MS : ttlMs)) return "use-cache";
  }
  if (callsSinceUtcMidnight >= DAILY_SOFT_LIMIT) return "blocked";
  if (lastRemaining !== null && lastRemaining < MIN_REMAINING) return "blocked";
  return "call";
}

export function utcMidnight(now: Date): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

export function nextUtcMidnight(now: Date): Date {
  return new Date(utcMidnight(now).getTime() + 24 * 60 * 60_000);
}
