CREATE TYPE "public"."bet_status" AS ENUM('pending', 'won', 'lost', 'push', 'void');--> statement-breakpoint
CREATE TYPE "public"."devig_method" AS ENUM('proportional', 'power');--> statement-breakpoint
CREATE TYPE "public"."market" AS ENUM('h2h', 'spreads', 'totals');--> statement-breakpoint
CREATE TYPE "public"."strategy" AS ENUM('value', 'kelly', 'flat', 'handicap', 'totals', 'rest', 'manual');--> statement-breakpoint
CREATE TABLE "api_calls" (
	"id" serial PRIMARY KEY NOT NULL,
	"called_at" timestamp with time zone DEFAULT now() NOT NULL,
	"endpoint" text NOT NULL,
	"http_status" integer,
	"daily_used" integer,
	"daily_remaining" integer,
	"error" text
);
--> statement-breakpoint
CREATE TABLE "bet_legs" (
	"id" serial PRIMARY KEY NOT NULL,
	"bet_id" integer NOT NULL,
	"event_id" text NOT NULL,
	"market" "market" NOT NULL,
	"selection" text NOT NULL,
	"point" numeric(6, 1),
	"odds_decimal" numeric(8, 3) NOT NULL,
	"fair_prob_at_bet" double precision,
	"ev_at_bet" double precision,
	"closing_odds_decimal" numeric(8, 3),
	"closing_fair_prob" double precision,
	"closing_minutes_before" integer,
	"clv" double precision,
	"result" "bet_status" DEFAULT 'pending' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bets" (
	"id" serial PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"stake" integer NOT NULL,
	"total_odds" numeric(12, 3) NOT NULL,
	"strategy" "strategy" NOT NULL,
	"note" text,
	"status" "bet_status" DEFAULT 'pending' NOT NULL,
	"profit" bigint,
	"settled_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "events" (
	"id" text PRIMARY KEY NOT NULL,
	"home_team" text NOT NULL,
	"away_team" text NOT NULL,
	"commence_time" timestamp with time zone NOT NULL,
	"completed" boolean DEFAULT false NOT NULL,
	"home_score" integer,
	"away_score" integer,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fetch_locks" (
	"endpoint" text PRIMARY KEY NOT NULL,
	"locked_until" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "model_predictions" (
	"event_id" text PRIMARY KEY NOT NULL,
	"computed_at" timestamp with time zone NOT NULL,
	"home_win_prob" double precision NOT NULL,
	"expected_margin" double precision NOT NULL,
	"expected_total" double precision NOT NULL
);
--> statement-breakpoint
CREATE TABLE "odds_snapshots" (
	"id" serial PRIMARY KEY NOT NULL,
	"event_id" text NOT NULL,
	"fetched_at" timestamp with time zone NOT NULL,
	"bookmaker" text NOT NULL,
	"market" "market" NOT NULL,
	"outcome" text NOT NULL,
	"point" numeric(6, 1),
	"price_decimal" numeric(8, 3) NOT NULL,
	"last_seen_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"bankroll" integer NOT NULL,
	"devig_method" "devig_method" NOT NULL,
	"ev_threshold" double precision NOT NULL,
	"kelly_fraction" double precision NOT NULL,
	"max_stake_pct" double precision NOT NULL,
	"flat_stake_pct" double precision NOT NULL,
	"spread_sigma" double precision NOT NULL,
	"totals_sigma" double precision NOT NULL,
	"home_points" double precision NOT NULL,
	"b2b_points" double precision NOT NULL,
	"rating_shrink" double precision NOT NULL
);
--> statement-breakpoint
ALTER TABLE "bet_legs" ADD CONSTRAINT "bet_legs_bet_id_bets_id_fk" FOREIGN KEY ("bet_id") REFERENCES "public"."bets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bet_legs" ADD CONSTRAINT "bet_legs_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "model_predictions" ADD CONSTRAINT "model_predictions_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "odds_snapshots" ADD CONSTRAINT "odds_snapshots_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "api_calls_endpoint_called_at_idx" ON "api_calls" USING btree ("endpoint","called_at");--> statement-breakpoint
CREATE INDEX "bet_legs_bet_id_idx" ON "bet_legs" USING btree ("bet_id");--> statement-breakpoint
CREATE INDEX "bet_legs_event_id_idx" ON "bet_legs" USING btree ("event_id");--> statement-breakpoint
CREATE INDEX "events_commence_time_idx" ON "events" USING btree ("commence_time");--> statement-breakpoint
CREATE INDEX "odds_snapshots_lookup_idx" ON "odds_snapshots" USING btree ("event_id","bookmaker","market","fetched_at");