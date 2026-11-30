CREATE TABLE `boxes` (
	`id` text PRIMARY KEY NOT NULL,
	`size` text NOT NULL,
	`number` integer NOT NULL,
	`created_at` integer NOT NULL,
	`retired_at` integer,
	CONSTRAINT "boxes_size_check" CHECK("boxes"."size" IN ('S', 'M', 'L'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `boxes_size_number_unique` ON `boxes` (`size`,`number`);