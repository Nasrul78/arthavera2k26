CREATE TYPE "public"."photobooth_order_status" AS ENUM('pending', 'paid', 'cancelled', 'expired');--> statement-breakpoint
CREATE TYPE "public"."photobooth_queue_status" AS ENUM('waiting', 'called', 'completed', 'no_show');--> statement-breakpoint
CREATE TABLE "photobooth_orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(60) NOT NULL,
	"whatsapp" varchar(20) NOT NULL,
	"email" varchar(255) NOT NULL,
	"group_size" integer NOT NULL,
	"social_consent" boolean DEFAULT false NOT NULL,
	"package_id" varchar(64) NOT NULL,
	"base_price" integer NOT NULL,
	"unique_code" integer NOT NULL,
	"total" integer NOT NULL,
	"payment_method" varchar(32) DEFAULT 'QRIS' NOT NULL,
	"status" "photobooth_order_status" DEFAULT 'pending' NOT NULL,
	"payment_ref" varchar(128),
	"expires_at" timestamp with time zone NOT NULL,
	"paid_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "photobooth_payment_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"provider" varchar(64) DEFAULT 'qris' NOT NULL,
	"external_id" varchar(128),
	"amount" integer NOT NULL,
	"matched_order_id" uuid,
	"raw_payload" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "photobooth_tickets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"queue_sequence" serial NOT NULL,
	"queue_number" varchar(16) NOT NULL,
	"ticket_code" varchar(32) NOT NULL,
	"queue_status" "photobooth_queue_status" DEFAULT 'waiting' NOT NULL,
	"checked_in_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "photobooth_tickets_order_id_unique" UNIQUE("order_id"),
	CONSTRAINT "photobooth_tickets_queue_sequence_unique" UNIQUE("queue_sequence"),
	CONSTRAINT "photobooth_tickets_queue_number_unique" UNIQUE("queue_number"),
	CONSTRAINT "photobooth_tickets_ticket_code_unique" UNIQUE("ticket_code")
);
--> statement-breakpoint
ALTER TABLE "photobooth_payment_events" ADD CONSTRAINT "photobooth_payment_events_matched_order_id_photobooth_orders_id_fk" FOREIGN KEY ("matched_order_id") REFERENCES "public"."photobooth_orders"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "photobooth_tickets" ADD CONSTRAINT "photobooth_tickets_order_id_photobooth_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."photobooth_orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "photobooth_orders_pending_total_uidx" ON "photobooth_orders" USING btree ("total") WHERE "photobooth_orders"."status" = 'pending';--> statement-breakpoint
CREATE INDEX "photobooth_orders_status_total_idx" ON "photobooth_orders" USING btree ("status","total");--> statement-breakpoint
CREATE INDEX "photobooth_orders_whatsapp_idx" ON "photobooth_orders" USING btree ("whatsapp");--> statement-breakpoint
CREATE INDEX "photobooth_payment_events_amount_idx" ON "photobooth_payment_events" USING btree ("amount");