const TIME_ZONE = "Europe/Budapest";

const hufFormat = new Intl.NumberFormat("hu-HU", { style: "currency", currency: "HUF", maximumFractionDigits: 0 });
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
