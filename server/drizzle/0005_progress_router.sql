CREATE TYPE "public"."drop_tracker" AS ENUM('room', 'encounter', 'contract', 'trial', 'ca-bonus');--> statement-breakpoint
ALTER TABLE "drops" ADD COLUMN "tracker" "drop_tracker" DEFAULT 'room' NOT NULL;--> statement-breakpoint
ALTER TABLE "drops" ADD COLUMN "dink_hash" text;--> statement-breakpoint
CREATE INDEX "drops_team_hash_idx" ON "drops" USING btree ("team_id","dink_hash");