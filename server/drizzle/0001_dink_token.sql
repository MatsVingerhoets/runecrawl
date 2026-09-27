-- existing rows get a random token; the app always supplies one for new rows
ALTER TABLE "users" ADD COLUMN "dink_token" text NOT NULL DEFAULT replace(gen_random_uuid()::text, '-', '');--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "dink_token" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_dink_token_unique" UNIQUE("dink_token");