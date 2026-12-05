import type { Market } from "@/db/schema";

export type { Market };

export type ApiOutcome = { name: string; description?: string | null; price: number | null; point: number | null };
export type ApiMarket = {
  key: string;
  period?: string | null;
  line_type?: string | null;
  team?: string | null;
  suspended_at?: string | null;
  outcomes: ApiOutcome[];
};
export type ApiBookmaker = { key: string; title: string; markets: ApiMarket[] };
export type ApiEvent = {
  id: string;
  sport_key: string;
  home_team: string;
  away_team: string;
  commence_time: string;
  live?: boolean;
  bookmakers: ApiBookmaker[];
};
export type ApiScore = {
  id: string;
  home_team: string;
  away_team: string;
  commence_time: string;
  status: string;
  home_score: number | null;
  away_score: number | null;
};

export type EventRow = {
  id: string;
  homeTeam: string;
  awayTeam: string;
  commenceTime: Date;
  completed: boolean;
  homeScore: number | null;
  awayScore: number | null;
};

export type OddsRow = {
  eventId: string;
  bookmaker: string;
  market: Market;
  outcome: string;
  point: number | null;
  priceDecimal: number;
};
