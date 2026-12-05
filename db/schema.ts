import {
  bigint,
  boolean,
  doublePrecision,
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const marketEnum = pgEnum("market", ["h2h", "spreads", "totals"]);
export const betStatusEnum = pgEnum("bet_status", ["pending", "won", "lost", "push", "void"]);
export const strategyEnum = pgEnum("strategy", ["value", "kelly", "flat", "handicap", "totals", "rest", "manual"]);
export const devigMethodEnum = pgEnum("devig_method", ["proportional", "power"]);

export type Market = (typeof marketEnum.enumValues)[number];
export type BetStatus = (typeof betStatusEnum.enumValues)[number];
export type Strategy = (typeof strategyEnum.enumValues)[number];

const odds = (name: string) => numeric(name, { precision: 8, scale: 3, mode: "number" });
const point = (name: string) => numeric(name, { precision: 6, scale: 1, mode: "number" });
const tstz = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });

export const apiCalls = pgTable("api_calls", {
  id: serial("id").primaryKey(),
  calledAt: tstz("called_at").notNull().defaultNow(),
  endpoint: text("endpoint").notNull(),
  httpStatus: integer("http_status"),
  dailyUsed: integer("daily_used"),
  dailyRemaining: integer("daily_remaining"),
  error: text("error"),
}, (t) => [index("api_calls_endpoint_called_at_idx").on(t.endpoint, t.calledAt)]);

export const events = pgTable("events", {
  id: text("id").primaryKey(),
  homeTeam: text("home_team").notNull(),
  awayTeam: text("away_team").notNull(),
  commenceTime: tstz("commence_time").notNull(),
  completed: boolean("completed").notNull().default(false),
  homeScore: integer("home_score"),
  awayScore: integer("away_score"),
  updatedAt: tstz("updated_at").notNull().defaultNow(),
}, (t) => [index("events_commence_time_idx").on(t.commenceTime)]);

export const oddsSnapshots = pgTable("odds_snapshots", {
  id: serial("id").primaryKey(),
  eventId: text("event_id").notNull().references(() => events.id, { onDelete: "cascade" }),
  fetchedAt: tstz("fetched_at").notNull(),
  bookmaker: text("bookmaker").notNull(),
  market: marketEnum("market").notNull(),
  outcome: text("outcome").notNull(),
  point: point("point"),
  priceDecimal: odds("price_decimal").notNull(),
  /** Last fetch that still returned this exact price; rows not seen in the latest fetch are withdrawn. */
  lastSeenAt: tstz("last_seen_at").notNull(),
}, (t) => [index("odds_snapshots_lookup_idx").on(t.eventId, t.bookmaker, t.market, t.fetchedAt)]);

/** Short leases so two page loads cannot both call PropLine. */
export const fetchLocks = pgTable("fetch_locks", {
  endpoint: text("endpoint").primaryKey(),
  lockedUntil: tstz("locked_until").notNull(),
});

export const bets = pgTable("bets", {
  id: serial("id").primaryKey(),
  createdAt: tstz("created_at").notNull().defaultNow(),
  stake: integer("stake").notNull(),
  totalOdds: numeric("total_odds", { precision: 12, scale: 3, mode: "number" }).notNull(),
  strategy: strategyEnum("strategy").notNull(),
  note: text("note"),
  status: betStatusEnum("status").notNull().default("pending"),
  profit: bigint("profit", { mode: "number" }),
  settledAt: tstz("settled_at"),
});

export const betLegs = pgTable("bet_legs", {
  id: serial("id").primaryKey(),
  betId: integer("bet_id").notNull().references(() => bets.id, { onDelete: "cascade" }),
  eventId: text("event_id").notNull().references(() => events.id),
  market: marketEnum("market").notNull(),
  selection: text("selection").notNull(),
  point: point("point"),
  oddsDecimal: odds("odds_decimal").notNull(),
  fairProbAtBet: doublePrecision("fair_prob_at_bet"),
  evAtBet: doublePrecision("ev_at_bet"),
  closingOddsDecimal: odds("closing_odds_decimal"),
  closingFairProb: doublePrecision("closing_fair_prob"),
  /** How long before tip-off the closing price was last seen. */
  closingMinutesBefore: integer("closing_minutes_before"),
  clv: doublePrecision("clv"),
  result: betStatusEnum("result").notNull().default("pending"),
}, (t) => [index("bet_legs_bet_id_idx").on(t.betId), index("bet_legs_event_id_idx").on(t.eventId)]);

/** Latest model output per game, overwritten until tip-off, used to check the model later. */
export const modelPredictions = pgTable("model_predictions", {
  eventId: text("event_id").primaryKey().references(() => events.id, { onDelete: "cascade" }),
  computedAt: tstz("computed_at").notNull(),
  homeWinProb: doublePrecision("home_win_prob").notNull(),
  expectedMargin: doublePrecision("expected_margin").notNull(),
  expectedTotal: doublePrecision("expected_total").notNull(),
});

/** Single row (id = 1). Missing row means defaults. */
export const settings = pgTable("settings", {
  id: integer("id").primaryKey().default(1),
  bankroll: integer("bankroll").notNull(),
  devigMethod: devigMethodEnum("devig_method").notNull(),
  evThreshold: doublePrecision("ev_threshold").notNull(),
  kellyFraction: doublePrecision("kelly_fraction").notNull(),
  maxStakePct: doublePrecision("max_stake_pct").notNull(),
  flatStakePct: doublePrecision("flat_stake_pct").notNull(),
  spreadSigma: doublePrecision("spread_sigma").notNull(),
  totalsSigma: doublePrecision("totals_sigma").notNull(),
  homePoints: doublePrecision("home_points").notNull(),
  b2bPoints: doublePrecision("b2b_points").notNull(),
  ratingShrink: doublePrecision("rating_shrink").notNull(),
});
