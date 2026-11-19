ALTER TABLE "dink_log" DROP CONSTRAINT "dink_log_user_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "dink_log" ADD CONSTRAINT "dink_log_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
DELETE FROM "dink_log" WHERE "user_id" IS NULL;
