PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_folders` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`parent_id` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`parent_id`) REFERENCES `folders`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_folders`("id", "name", "parent_id", "created_at") SELECT "id", "name", "parent_id", "created_at" FROM `folders`;--> statement-breakpoint
DROP TABLE `folders`;--> statement-breakpoint
ALTER TABLE `__new_folders` RENAME TO `folders`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE TABLE `__new_items` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`quantity` integer DEFAULT 0 NOT NULL,
	`min_quantity` integer DEFAULT 0 NOT NULL,
	`location_id` text,
	`category_id` text,
	`folder_id` text,
	`memo` text,
	`updated_at` text NOT NULL,
	`alarm_at` text,
	`alarm_message` text,
	`notification_id` text,
	`image_uri` text,
	`barcode` text,
	FOREIGN KEY (`location_id`) REFERENCES `locations`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`folder_id`) REFERENCES `folders`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_items`("id", "name", "quantity", "min_quantity", "location_id", "category_id", "folder_id", "memo", "updated_at", "alarm_at", "alarm_message", "notification_id", "image_uri", "barcode") SELECT "id", "name", "quantity", "min_quantity", "location_id", "category_id", "folder_id", "memo", "updated_at", "alarm_at", "alarm_message", "notification_id", "image_uri", "barcode" FROM `items`;--> statement-breakpoint
DROP TABLE `items`;--> statement-breakpoint
ALTER TABLE `__new_items` RENAME TO `items`;--> statement-breakpoint
CREATE TABLE `__new_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`item_id` text,
	`log_type` text NOT NULL,
	`message` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`item_id`) REFERENCES `items`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_logs`("id", "item_id", "log_type", "message", "created_at") SELECT "id", "item_id", "log_type", "message", "created_at" FROM `logs`;--> statement-breakpoint
DROP TABLE `logs`;--> statement-breakpoint
ALTER TABLE `__new_logs` RENAME TO `logs`;--> statement-breakpoint
UPDATE `items` SET `location_id` = NULL WHERE `location_id` IS NOT NULL AND `location_id` NOT IN (SELECT `id` FROM `locations`);--> statement-breakpoint
UPDATE `items` SET `category_id` = NULL WHERE `category_id` IS NOT NULL AND `category_id` NOT IN (SELECT `id` FROM `categories`);--> statement-breakpoint
UPDATE `folders` SET `parent_id` = NULL WHERE `parent_id` IS NOT NULL AND `parent_id` NOT IN (SELECT `id` FROM `folders`);--> statement-breakpoint
UPDATE `items` SET `folder_id` = NULL WHERE `folder_id` IS NOT NULL AND `folder_id` NOT IN (SELECT `id` FROM `folders`);--> statement-breakpoint
DELETE FROM `logs` WHERE `item_id` IS NOT NULL AND `item_id` NOT IN (SELECT `id` FROM `items`);