CREATE TABLE `batches` (
	`id` integer PRIMARY KEY NOT NULL,
	`dish_id` integer NOT NULL,
	`frozen_on` text NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`dish_id`) REFERENCES `dishes`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `batches_dish_id` ON `batches` (`dish_id`);--> statement-breakpoint
CREATE TABLE `dishes` (
	`id` integer PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`name_key` text NOT NULL,
	`shelf_life_days` integer,
	`notes` text DEFAULT '' NOT NULL,
	`created_at` integer NOT NULL,
	`archived_at` integer
);
--> statement-breakpoint
CREATE UNIQUE INDEX `dishes_active_name` ON `dishes` (`name_key`) WHERE "dishes"."archived_at" IS NULL;--> statement-breakpoint
CREATE TABLE `takeouts` (
	`id` integer PRIMARY KEY NOT NULL,
	`box_id` text NOT NULL,
	`batch_id` integer NOT NULL,
	`taken_on` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`box_id`) REFERENCES `boxes`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`batch_id`) REFERENCES `batches`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `takeouts_batch_id` ON `takeouts` (`batch_id`);--> statement-breakpoint
ALTER TABLE `boxes` ADD `batch_id` integer REFERENCES batches(id);--> statement-breakpoint
CREATE INDEX `boxes_batch_id` ON `boxes` (`batch_id`);