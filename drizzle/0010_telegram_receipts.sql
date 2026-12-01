CREATE TABLE "chat_links" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"channel" text NOT NULL,
	"chat_id" text NOT NULL,
	"phone" text,
	"booking_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chat_link_target" CHECK (("chat_links"."phone" is null) <> ("chat_links"."booking_id" is null))
);
--> statement-breakpoint
ALTER TABLE "chat_links" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "chat_links" ADD CONSTRAINT "chat_links_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."bookings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "chat_links_channel_chat_id_phone_index" ON "chat_links" USING btree ("channel","chat_id","phone");--> statement-breakpoint
CREATE UNIQUE INDEX "chat_links_channel_chat_id_booking_id_index" ON "chat_links" USING btree ("channel","chat_id","booking_id");--> statement-breakpoint
CREATE INDEX "chat_links_phone_index" ON "chat_links" USING btree ("phone");--> statement-breakpoint
CREATE INDEX "chat_links_booking_id_index" ON "chat_links" USING btree ("booking_id");