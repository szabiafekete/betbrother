import { inArray } from "drizzle-orm";
import type { AnyDb } from "@/db/client";
import { events, type Market } from "@/db/schema";

/** Server-side check that each pick belongs to its game: a team of the game, or Over/Under for totals. */
export async function checkSelections(
  db: AnyDb,
  legs: { eventId: string; market: Market; selection: string }[],
): Promise<Record<string, string>> {
  const ids = [...new Set(legs.map((l) => l.eventId))];
  const rows = ids.length ? await db.select().from(events).where(inArray(events.id, ids)) : [];
  const byId = new Map(rows.map((e) => [e.id, e]));
  const errors: Record<string, string> = {};
  legs.forEach((l, i) => {
    const e = byId.get(l.eventId);
    if (!e) errors[`legs.${i}`] = "Ezt a meccset nem ismerem.";
    else if (l.market === "totals" ? !["Over", "Under"].includes(l.selection) : ![e.homeTeam, e.awayTeam].includes(l.selection))
      errors[`legs.${i}`] = "Ez a tipp nem ehhez a meccshez tartozik.";
  });
  return errors;
}
