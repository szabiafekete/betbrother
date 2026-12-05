const TIME_ZONE = "Europe/Budapest";

const hufFormat = new Intl.NumberFormat("hu-HU", { style: "currency", currency: "HUF", maximumFractionDigits: 0, useGrouping: "always" });
const timeFormat = new Intl.DateTimeFormat("hu-HU", { timeZone: TIME_ZONE, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

/** European decimal odds with a Hungarian decimal comma: 1.85 → "1,85". */
export function formatOdds(d: number): string {
  return d.toFixed(2).replace(".", ",");
}

/**
 * Parse decimal odds typed as "1,85" or "1.85". Returns null for anything
 * that is not valid European odds, including American-looking integers like "185".
 */
export function parseOdds(input: string): number | null {
  const text = input.trim();
  const match = /^(\d+)([.,]\d{1,3})?$/.exec(text);
  if (!match) return null;
  const value = Number(text.replace(",", "."));
  if (!match[2] && value >= 100) return null;
  if (value < 1.01 || value > 1000) return null;
  return value;
}

export function formatHuf(n: number): string {
  return hufFormat.format(n);
}

/** 0.034 → "3,4%", −0.052 → "−5,2%". */
export function formatPct(x: number): string {
  const text = Math.abs(x * 100).toFixed(1).replace(".", ",");
  return `${x < 0 ? "−" : ""}${text}%`;
}

/** ISO timestamp → Budapest local "HH:mm". */
export function formatTime(iso: string): string {
  return timeFormat.format(new Date(iso));
}

const monthDay = new Intl.DateTimeFormat("hu-HU", { timeZone: "UTC", month: "long", day: "numeric" });
const weekday = new Intl.DateTimeFormat("hu-HU", { timeZone: "UTC", weekday: "long" });

/** A US game day (YYYY-MM-DD) as the Budapest night it is played in: "december 5–6., péntek éjjel". */
export function formatNight(ymd: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const day = new Date(Date.UTC(y, m - 1, d));
  const next = new Date(Date.UTC(y, m - 1, d + 1));
  const sameMonth = day.getUTCMonth() === next.getUTCMonth();
  const range = sameMonth
    ? `${monthDay.format(day).replace(/\.$/, "")}–${next.getUTCDate()}.`
    : `${monthDay.format(day)} – ${monthDay.format(next)}`;
  return `${range}, ${weekday.format(day)} éjjel`;
}

/** Signed number with decimal comma and a real minus: 4.23 → "+4,2". */
export function formatSigned(x: number, decimals = 1): string {
  const text = Math.abs(x).toFixed(decimals).replace(".", ",");
  return `${x < 0 ? "−" : "+"}${text}`;
}

/** Handicap or total line typed as "-4,5", "−4,5", "+4.5" or "221,5"; at most one decimal. */
export function parseLine(input: string): number | null {
  const text = input.trim().replace("−", "-");
  if (!/^[+-]?\d+([.,]\d)?$/.test(text)) return null;
  return Number(text.replace(",", "."));
}

const dateTimeFormat = new Intl.DateTimeFormat("hu-HU", { timeZone: TIME_ZONE, month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const dateFormat = new Intl.DateTimeFormat("hu-HU", { timeZone: TIME_ZONE, month: "short", day: "numeric" });

/** "dec. 5. 23:10" in Budapest time. */
export function formatDateTime(iso: string): string {
  return dateTimeFormat.format(new Date(iso));
}

/** "dec. 5." in Budapest time. */
export function formatDate(iso: string): string {
  return dateFormat.format(new Date(iso));
}

const TWO_WORD_NICKNAMES = ["Trail Blazers"];

/** Short team name for narrow screens: "Detroit Pistons" → "Pistons". */
export function teamNickname(name: string): string {
  const two = TWO_WORD_NICKNAMES.find((n) => name.endsWith(` ${n}`));
  if (two) return two;
  const words = name.trim().split(/\s+/);
  return words[words.length - 1];
}
