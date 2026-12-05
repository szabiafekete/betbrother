import "server-only";
import { connection } from "next/server";
import { getDb } from "@/db/client";
import { buildSlate } from "@/lib/analysis/slate";
import { toSlateView, type GameView } from "@/lib/analysis/view";
import { countOpenBets, settledProfit } from "@/lib/bets/manage";
import { settlePending } from "@/lib/bets/settle";
import { fitRatings } from "@/lib/model/ratings";
import { getOdds, getScores } from "@/lib/propline";
import type { Notice } from "@/lib/propline/service";
import type { OddsRow } from "@/lib/propline/types";
import { getSettings, withCurrentBankroll, type Settings } from "@/lib/settings";
import { loadEventsSince, loggedKeys, savePredictions, tippmixHistory, type PricePoint } from "./store";

const HISTORY_DAYS = 120;

export type SlateData = {
  games: GameView[];
  history: Record<string, PricePoint[]>;
  settings: Settings;
  fetchedAt: string | null;
  notice: Notice;
  openBets: number;
  requestsToday: number;
};

/** Everything the "Mai meccsek" page needs. Also settles finished bets while scores are fresh. */
export async function loadSlate(): Promise<SlateData> {
  await connection();
  const db = await getDb();
  const now = new Date();
  const saved = await getSettings(db);

  let odds: OddsRow[] = [];
  let fetchedAt: Date | null = null;
  let notice: Notice = null;
  let requestsToday = 0;
  try {
    const r = await getOdds({ force: false });
    odds = r.data.odds;
    fetchedAt = r.fetchedAt;
    notice = r.notice;
    requestsToday = r.quota.used;
  } catch (err) {
    console.error("odds refresh failed", err);
    notice = "error";
  }

  try {
    await getScores();
    await settlePending(db, now);
  } catch (err) {
    console.error("scores or settlement failed", err);
  }

  const settings = withCurrentBankroll(saved, await settledProfit(db));
  const events = await loadEventsSince(db, new Date(now.getTime() - HISTORY_DAYS * 86_400_000));
  const ratings = fitRatings(events, { homePoints: settings.homePoints, shrink: settings.ratingShrink });
  const rows = buildSlate(events, odds, ratings, settings, now);
  await savePredictions(
    db,
    rows.map((r) => ({
      eventId: r.event.id,
      homeWinProb: r.prediction.homeWinProb,
      expectedMargin: r.prediction.expectedMargin,
      expectedTotal: r.prediction.expectedTotal,
    })),
    now,
  );
  const ids = rows.map((r) => r.event.id);
  const [logged, history, openBets] = await Promise.all([loggedKeys(db, ids), tippmixHistory(db, ids), countOpenBets(db)]);

  return {
    games: toSlateView(rows, events, logged),
    history,
    settings,
    fetchedAt: fetchedAt?.toISOString() ?? null,
    notice,
    openBets,
    requestsToday,
  };
}
