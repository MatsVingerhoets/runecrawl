CREATE TYPE "public"."ca_source" AS ENUM('dink-ca', 'dink-kill', 'manual', 'admin');--> statement-breakpoint
CREATE TYPE "public"."ca_status" AS ENUM('counted', 'undone');--> statement-breakpoint
CREATE TABLE "ca_completions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" uuid NOT NULL,
	"team_id" uuid NOT NULL,
	"user_id" uuid,
	"ca_id" text NOT NULL,
	"source" "ca_source" NOT NULL,
	"status" "ca_status" DEFAULT 'counted' NOT NULL,
	"tile_id" text NOT NULL,
	"dink_hash" text,
	"raw" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"undone_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "ca_completions" ADD CONSTRAINT "ca_completions_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ca_completions" ADD CONSTRAINT "ca_completions_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ca_completions" ADD CONSTRAINT "ca_completions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ca_completions_team_idx" ON "ca_completions" USING btree ("team_id","ca_id");--> statement-breakpoint
CREATE INDEX "ca_completions_event_idx" ON "ca_completions" USING btree ("event_id");