CREATE TABLE "boss_clears" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" uuid NOT NULL,
	"boss_room" text NOT NULL,
	"team_id" uuid NOT NULL,
	"place" integer NOT NULL,
	"cleared_at" timestamp with time zone DEFAULT now() NOT NULL,
	"voided" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
ALTER TABLE "boss_clears" ADD CONSTRAINT "boss_clears_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "boss_clears" ADD CONSTRAINT "boss_clears_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "boss_clears_team_idx" ON "boss_clears" USING btree ("event_id","boss_room","team_id");--> statement-breakpoint
CREATE UNIQUE INDEX "boss_clears_place_idx" ON "boss_clears" USING btree ("event_id","boss_room","place");