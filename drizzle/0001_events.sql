CREATE TABLE "events" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "events_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"code" text NOT NULL,
	"name" text NOT NULL,
	"venue" text NOT NULL,
	"category" text NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"price" numeric(10, 2) NOT NULL,
	"seats" integer NOT NULL,
	"image" text,
	CONSTRAINT "events_code_unique" UNIQUE("code"),
	CONSTRAINT "available_seats" CHECK ("events"."seats" >= 0)
);
