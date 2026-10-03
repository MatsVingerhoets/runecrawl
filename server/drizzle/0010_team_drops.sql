ALTER TYPE "public"."drop_status" ADD VALUE 'ignored';--> statement-breakpoint
ALTER TABLE "drops" ADD COLUMN "npc" text;