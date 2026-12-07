CREATE INDEX `folders_parent_id_idx` ON `folders` (`parent_id`);--> statement-breakpoint
CREATE INDEX `items_folder_id_idx` ON `items` (`folder_id`);--> statement-breakpoint
CREATE INDEX `items_barcode_idx` ON `items` (`barcode`);--> statement-breakpoint
CREATE INDEX `items_location_id_idx` ON `items` (`location_id`);--> statement-breakpoint
CREATE INDEX `items_category_id_idx` ON `items` (`category_id`);--> statement-breakpoint
CREATE INDEX `items_alarm_at_idx` ON `items` (`alarm_at`);--> statement-breakpoint
CREATE INDEX `logs_item_id_idx` ON `logs` (`item_id`);--> statement-breakpoint
CREATE INDEX `logs_created_at_idx` ON `logs` (`created_at`);