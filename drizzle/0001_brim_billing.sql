CREATE TABLE `stripe_events` (
	`id` text PRIMARY KEY NOT NULL,
	`payload` text NOT NULL,
	`received` integer NOT NULL,
	`session` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `shares` (
	`id` text PRIMARY KEY NOT NULL,
	`payload` text NOT NULL,
	`expires` integer NOT NULL,
	`response` text NOT NULL
);
