import "server-only";
import { getDb } from "@/db/client";
import { DrizzleProplineRepo } from "./repo";
import { createProplineService } from "./service";

function service() {
  const apiKey = process.env.PROPLINE_API_KEY;
  if (!apiKey) throw new Error("PROPLINE_API_KEY is not set");
  return createProplineService({ repo: new DrizzleProplineRepo(getDb()), fetcher: fetch, apiKey, now: () => new Date() });
}

export const getOdds = (opts: { force: boolean }) => service().getOdds(opts);
export const getScores = () => service().getScores();
export const getQuota = () => service().getQuota();

export type { EventRow, Market, OddsRow } from "./types";
