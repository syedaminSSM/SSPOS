CREATE TABLE `customer` (
	`id` text PRIMARY KEY NOT NULL,
	`created_by` text NOT NULL,
	`name` text NOT NULL,
	`phone` text NOT NULL,
	`email` text,
	`address` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`created_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `customer_owner_phone_unique` ON `customer` (`created_by`,`phone`);--> statement-breakpoint
CREATE INDEX `customer_owner_name_idx` ON `customer` (`created_by`,`name`);--> statement-breakpoint
CREATE TABLE `sale_order` (
	`id` text PRIMARY KEY NOT NULL,
	`created_by` text NOT NULL,
	`customer_id` text,
	`status` text DEFAULT 'draft' NOT NULL,
	`items` text NOT NULL,
	`total` real DEFAULT 0 NOT NULL,
	`payment_method` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`completed_at` integer,
	FOREIGN KEY (`created_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`customer_id`) REFERENCES `customer`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `sale_order_owner_status_idx` ON `sale_order` (`created_by`,`status`);--> statement-breakpoint
CREATE INDEX `sale_order_customer_idx` ON `sale_order` (`customer_id`);