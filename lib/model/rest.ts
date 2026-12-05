import type { EventRow } from "@/lib/propline/types";

const easternFormat = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" });

/** NBA calendar day (US Eastern) as YYYY-MM-DD. */
export function easternDate(d: Date): string {
  return easternFormat.format(d);
}

function previousDay(ymd: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10);
}

/** True when the team has a game on the US-Eastern day before `commence`. */
export function isBackToBack(team: string, commence: Date, events: EventRow[]): boolean {
  const yesterday = previousDay(easternDate(commence));
  return events.some((e) => (e.homeTeam === team || e.awayTeam === team) && easternDate(e.commenceTime) === yesterday);
}
