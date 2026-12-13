CREATE TABLE `guests` (
	`room` text NOT NULL,
	`token` text NOT NULL,
	`slot` integer NOT NULL,
	`name` text NOT NULL,
	`pose` text NOT NULL,
	`seen` integer NOT NULL,
	`seq` integer NOT NULL,
	`wave` integer NOT NULL,
	PRIMARY KEY(`room`, `token`)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `room_slot` ON `guests` (`room`,`slot`);--> statement-breakpoint
CREATE TABLE `worlds` (
	`room` text PRIMARY KEY NOT NULL,
	`state` text NOT NULL,
	`updated` integer NOT NULL
);
