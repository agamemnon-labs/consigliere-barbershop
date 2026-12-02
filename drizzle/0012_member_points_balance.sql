ALTER TABLE "bookings" ADD COLUMN "paid_with_balance" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "point_ledger" ADD COLUMN "booking_id" uuid;--> statement-breakpoint
ALTER TABLE "point_ledger" ADD CONSTRAINT "point_ledger_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."bookings"("id") ON DELETE no action ON UPDATE no action;