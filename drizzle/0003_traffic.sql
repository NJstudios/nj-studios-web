CREATE TABLE `traffic` (
	`sid` text PRIMARY KEY NOT NULL,
	`started` integer NOT NULL,
	`source` text NOT NULL,
	`campaign` text NOT NULL,
	`entry` text NOT NULL,
	`stage` integer NOT NULL,
	`edited` integer NOT NULL,
	`compared` integer NOT NULL,
	`expanded` integer NOT NULL,
	`errors` integer NOT NULL,
	`full` integer NOT NULL,
	`quick` integer NOT NULL,
	`audit` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `traffic_started` ON `traffic` (`started`);