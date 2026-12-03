CREATE TABLE "store_settings" (
	"id" serial PRIMARY KEY NOT NULL,
	"whatsapp_phone" varchar(20),
	"updated_at" timestamp DEFAULT now() NOT NULL
);
