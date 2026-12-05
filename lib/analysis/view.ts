import { formatNight, formatTime } from "@/lib/format";
import { formLine } from "@/lib/model/form";
import type { EventRow } from "@/lib/propline/types";
import type { Flag, MatchRow, Side } from "./slate";

export type SideView = Omit<Side, "flags"> & { flags: Flag[]; form: number[]; logged: boolean };

export type GameView = {
  id: string;
  commenceIso: string;
  time: string;
  nbaDate: string;
  night: string;
  tippmixMargin: number | null;
  expectedMargin: number;
  expectedTotal: number;
  lowData: boolean;
  bestEv: number | null;
  modelReady: boolean;
  /** Home first, as Tippmix lists games. */
  sides: [SideView, SideView];
};

/** Serializable rows for the slate table. `logged` holds "eventId|team" keys of bets already recorded. */
export function toSlateView(rows: MatchRow[], events: EventRow[], logged: Set<string>): GameView[] {
  return rows.map((r) => {
    const side = (s: Side): SideView => ({
      ...s,
      form: formLine(s.team, events, r.event.commenceTime),
      logged: logged.has(`${r.event.id}|${s.team}`),
    });
    return {
      id: r.event.id,
      commenceIso: r.event.commenceTime.toISOString(),
      time: formatTime(r.event.commenceTime.toISOString()),
      nbaDate: r.nbaDate,
      night: formatNight(r.nbaDate),
      tippmixMargin: r.tippmixMargin,
      expectedMargin: r.prediction.expectedMargin,
      expectedTotal: r.prediction.expectedTotal,
      lowData: r.prediction.lowData,
      bestEv: r.bestEv,
      modelReady: r.modelReady,
      sides: [side(r.home), side(r.away)],
    };
  });
}

export type View = "model" | "tippmix";

const nullsLast = (a: number | null, b: number | null, dir: 1 | -1) =>
  a === null && b === null ? 0 : a === null ? 1 : b === null ? -1 : (a - b) * dir;

/** Tippmix view: lowest margin first. Model view: best value first. Ties by kickoff; missing values last. */
export function sortGames(games: GameView[], view: View): GameView[] {
  return [...games].sort(
    (a, b) =>
      (view === "model" ? nullsLast(a.bestEv, b.bestEv, -1) : nullsLast(a.tippmixMargin, b.tippmixMargin, 1)) ||
      a.commenceIso.localeCompare(b.commenceIso),
  );
}
