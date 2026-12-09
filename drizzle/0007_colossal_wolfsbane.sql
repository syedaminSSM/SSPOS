CREATE TABLE `sale_return` (
	`id` text PRIMARY KEY NOT NULL,
	`sale_id` text NOT NULL,
	`created_by` text NOT NULL,
	`source_item_index` integer NOT NULL,
	`source_product_id` text NOT NULL,
	`quantity` integer NOT NULL,
	`return_type` text NOT NULL,
	`return_value` real NOT NULL,
	`replacement_product_id` text,
	`replacement_quantity` integer,
	`replacement_order_unit` text,
	`replacement_value` real DEFAULT 0 NOT NULL,
	`adjustment_type` text DEFAULT 'none' NOT NULL,
	`adjustment_amount` real DEFAULT 0 NOT NULL,
	`reason` text NOT NULL,
	`note` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`sale_id`) REFERENCES `sale_order`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`created_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "sale_return_amounts_check" CHECK("sale_return"."quantity" > 0 AND "sale_return"."return_value" >= 0 AND "sale_return"."replacement_value" >= 0 AND "sale_return"."adjustment_amount" >= 0)
);
--> statement-breakpoint
CREATE INDEX `sale_return_sale_created_idx` ON `sale_return` (`sale_id`,`source_item_index`,`created_at`);