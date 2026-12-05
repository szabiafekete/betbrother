import "server-only";
import { getDb } from "@/db/client";
import { DrizzleProplineRepo } from "./repo";
import { createProplineService } from "./service";

async function service() {
  const apiKey = process.env.PROPLINE_API_KEY;
  if (!apiKey) throw new Error("PROPLINE_API_KEY is not set");
  return createProplineService({ repo: new DrizzleProplineRepo(await getDb()), fetcher: fetch, apiKey, now: () => new Date() });
}

export const getOdds = async (opts: { force: boolean }) => (await service()).getOdds(opts);
export const getScores = async () => (await service()).getScores();
/** Quota needs no API key: it only reads the call log. */
export const getQuota = async () =>
  createProplineService({ repo: new DrizzleProplineRepo(await getDb()), fetcher: fetch, apiKey: "", now: () => new Date() }).getQuota();

export type { EventRow, Market, OddsRow } from "./types";
