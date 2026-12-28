ALTER TABLE `traffic` ADD `browser` text;--> statement-breakpoint
ALTER TABLE `traffic` ADD `network` text;--> statement-breakpoint
ALTER TABLE `traffic` ADD `activity` text;--> statement-breakpoint
ALTER TABLE `traffic` ADD `seen` integer;--> statement-breakpoint
ALTER TABLE `traffic` ADD `booked` integer DEFAULT 0 NOT NULL;