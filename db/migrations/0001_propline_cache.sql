CREATE TABLE "fetch_locks" (
	"endpoint" text PRIMARY KEY NOT NULL,
	"locked_until" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "odds_snapshots" ADD COLUMN "last_seen_at" timestamp with time zone NOT NULL;