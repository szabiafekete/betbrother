import { eq } from "drizzle-orm";
import type { AnyDb } from "@/db/client";
import { settings as settingsTable } from "@/db/schema";

export type DevigMethodSetting = "proportional" | "power";

export type Settings = {
  bankroll: number;
  devigMethod: DevigMethodSetting;
  evThreshold: number;
  kellyFraction: number;
  maxStakePct: number;
  flatStakePct: number;
  spreadSigma: number;
  totalsSigma: number;
  homePoints: number;
  b2bPoints: number;
  ratingShrink: number;
};

export const DEFAULT_SETTINGS: Settings = {
  bankroll: 100000,
  devigMethod: "proportional",
  evThreshold: 0.03,
  kellyFraction: 0.25,
  maxStakePct: 0.02,
  flatStakePct: 0.01,
  spreadSigma: 12,
  totalsSigma: 19,
  homePoints: 2,
  b2bPoints: -2,
  ratingShrink: 5,
};

type NumberRule = { min: number; max: number; minInclusive: boolean; integer?: boolean; message: string };

const NUMBER_RULES: Record<Exclude<keyof Settings, "devigMethod">, NumberRule> = {
  bankroll: { min: 1000, max: 1_000_000_000, minInclusive: true, integer: true, message: "Egész forintösszeg kell, legalább 1000 Ft." },
  evThreshold: { min: 0, max: 0.5, minInclusive: true, message: "0 és 50% közötti érték kell." },
  kellyFraction: { min: 0, max: 1, minInclusive: false, message: "0-nál nagyobb, legfeljebb 1 lehet." },
  maxStakePct: { min: 0, max: 0.1, minInclusive: false, message: "0-nál nagyobb, legfeljebb 10% lehet." },
  flatStakePct: { min: 0, max: 0.1, minInclusive: false, message: "0-nál nagyobb, legfeljebb 10% lehet." },
  spreadSigma: { min: 0, max: 50, minInclusive: false, message: "0-nál nagyobb, legfeljebb 50 pont lehet." },
  totalsSigma: { min: 0, max: 50, minInclusive: false, message: "0-nál nagyobb, legfeljebb 50 pont lehet." },
  homePoints: { min: -10, max: 10, minInclusive: true, message: "−10 és 10 pont közötti érték kell." },
  b2bPoints: { min: -10, max: 10, minInclusive: true, message: "−10 és 10 pont közötti érték kell." },
  ratingShrink: { min: 0, max: 50, minInclusive: true, message: "0 és 50 meccs közötti érték kell." },
};

export function validateSettings(
  input: unknown,
): { ok: true; value: Settings } | { ok: false; errors: Record<string, string> } {
  if (typeof input !== "object" || input === null) return { ok: false, errors: { form: "Hiányzó beállítások." } };
  const raw = input as Record<string, unknown>;
  const errors: Record<string, string> = {};
  const value = {} as Settings;

  for (const [key, rule] of Object.entries(NUMBER_RULES) as [keyof typeof NUMBER_RULES, NumberRule][]) {
    const n = raw[key];
    const valid =
      typeof n === "number" &&
      Number.isFinite(n) &&
      (rule.minInclusive ? n >= rule.min : n > rule.min) &&
      n <= rule.max &&
      (!rule.integer || Number.isInteger(n));
    if (valid) value[key] = n;
    else errors[key] = rule.message;
  }

  if (raw.devigMethod === "proportional" || raw.devigMethod === "power") value.devigMethod = raw.devigMethod;
  else errors.devigMethod = "Válassz: arányos vagy hatvány módszer.";

  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, value };
}

export async function getSettings(db: AnyDb): Promise<Settings> {
  const [row] = await db.select().from(settingsTable).where(eq(settingsTable.id, 1)).limit(1);
  if (!row) return DEFAULT_SETTINGS;
  return {
    bankroll: row.bankroll,
    devigMethod: row.devigMethod,
    evThreshold: row.evThreshold,
    kellyFraction: row.kellyFraction,
    maxStakePct: row.maxStakePct,
    flatStakePct: row.flatStakePct,
    spreadSigma: row.spreadSigma,
    totalsSigma: row.totalsSigma,
    homePoints: row.homePoints,
    b2bPoints: row.b2bPoints,
    ratingShrink: row.ratingShrink,
  };
}

/** Upsert the single settings row. */
export async function saveSettings(db: AnyDb, s: Settings): Promise<void> {
  await db
    .insert(settingsTable)
    .values({ id: 1, ...s })
    .onConflictDoUpdate({ target: settingsTable.id, set: s });
}

/** Stakes use the current bankroll: the starting amount plus profit from settled bets. */
export function withCurrentBankroll(s: Settings, settledProfit: number): Settings {
  return { ...s, bankroll: Math.max(0, s.bankroll + settledProfit) };
}
