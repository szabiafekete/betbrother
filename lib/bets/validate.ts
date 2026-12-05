import { strategyEnum, type Market, type Strategy } from "@/db/schema";
import { parseOdds } from "@/lib/format";
import type { NewBet } from "./repo";

const MARKETS: readonly Market[] = ["h2h", "spreads", "totals"];
const MAX_LEGS = 20;
const MIN_STAKE = 100;
const MAX_STAKE = 10_000_000;
const MAX_PAYOUT = 1_000_000_000;

type Errors = Record<string, string>;

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;

function parseStake(v: unknown): number | null {
  const text = typeof v === "number" ? String(v) : typeof v === "string" ? v.replace(/[\s ]/g, "") : "";
  if (!/^\d+$/.test(text)) return null;
  return Number(text);
}

/** Check a bet slip from the form. Odds arrive as typed ("1,85"); fair probability is the model's. */
export function validateBet(input: unknown): { ok: true; value: NewBet } | { ok: false; errors: Errors } {
  if (!isRecord(input)) return { ok: false, errors: { form: "Hiányzó adatok." } };
  const errors: Errors = {};

  const stake = parseStake(input.stake);
  if (stake === null) errors.stake = "Egész forintösszeget adj meg.";
  else if (stake < MIN_STAKE) errors.stake = "Legalább 100 Ft.";
  else if (stake > MAX_STAKE) errors.stake = "Legfeljebb 10 000 000 Ft.";

  const strategy = (strategyEnum.enumValues as readonly string[]).includes(input.strategy as string)
    ? (input.strategy as Strategy)
    : null;
  if (!strategy) errors.strategy = "Válassz stratégiát.";

  const note = typeof input.note === "string" ? input.note.trim().slice(0, 200) : "";

  const rawLegs = Array.isArray(input.legs) ? input.legs : [];
  if (rawLegs.length === 0) errors.legs = "Legalább egy tipp kell.";
  if (rawLegs.length > MAX_LEGS) errors.legs = `Legfeljebb ${MAX_LEGS} tipp lehet egy szelvényen.`;

  const seen = new Set<string>();
  const legs: NewBet["legs"] = [];
  rawLegs.forEach((raw, i) => {
    if (!isRecord(raw) || typeof raw.eventId !== "string" || typeof raw.selection !== "string" || !MARKETS.includes(raw.market as Market)) {
      errors[`legs.${i}`] = "Hibás tipp.";
      return;
    }
    const market = raw.market as Market;
    const key = `${raw.eventId}|${market}`;
    if (seen.has(key)) errors.legs = "Egy meccs egy piacáról csak egy tipp lehet a szelvényen.";
    seen.add(key);

    const odds = parseOdds(typeof raw.odds === "string" ? raw.odds : String(raw.odds ?? ""));
    if (odds === null) errors[`legs.${i}.odds`] = "Európai szorzót adj meg, például 1,85.";

    const point = typeof raw.point === "number" && Number.isFinite(raw.point) ? raw.point : null;
    if (market !== "h2h") {
      if (point === null) errors[`legs.${i}.point`] = "Add meg a vonalat.";
      else if (!Number.isInteger(point * 2)) errors[`legs.${i}.point`] = "A vonal 0,5-ös lépésekben adható meg.";
    }

    const modelProb = typeof raw.modelProb === "number" && raw.modelProb > 0 && raw.modelProb < 1 ? raw.modelProb : null;
    if (odds !== null) {
      legs.push({
        eventId: raw.eventId,
        market,
        selection: raw.selection,
        point: market === "h2h" ? null : point,
        oddsDecimal: odds,
        fairProbAtBet: modelProb,
        evAtBet: modelProb === null ? null : modelProb * odds - 1,
      });
    }
  });

  const totalOdds = legs.reduce((acc, l) => acc * l.oddsDecimal, 1);
  if (stake !== null && !errors.stake && stake * totalOdds > MAX_PAYOUT) {
    errors.stake = "Ekkora kifizetést nem tudok nyilvántartani (legfeljebb 1 milliárd Ft).";
  }

  if (Object.keys(errors).length || stake === null || !strategy) return { ok: false, errors };
  return { ok: true, value: { stake, strategy, note: note || null, legs } };
}
