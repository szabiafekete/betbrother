import type { EventRow } from "@/lib/propline/types";

/** The team's last `count` final margins before `before`, most recent first (+ won by, − lost by). */
export function formLine(team: string, events: EventRow[], before: Date, count = 5): number[] {
  return events
    .filter(
      (e) =>
        e.completed &&
        e.homeScore !== null &&
        e.awayScore !== null &&
        e.commenceTime < before &&
        (e.homeTeam === team || e.awayTeam === team),
    )
    .sort((a, b) => b.commenceTime.getTime() - a.commenceTime.getTime())
    .slice(0, count)
    .map((e) => {
      const margin = (e.homeScore as number) - (e.awayScore as number);
      return e.homeTeam === team ? margin : -margin;
    });
}
