CREATE TABLE `invoice_sequence` (
	`pricing_tier` text PRIMARY KEY NOT NULL,
	`last_number` integer DEFAULT 100 NOT NULL
);
--> statement-breakpoint
ALTER TABLE `sale_order` ADD `invoice_number` text;--> statement-breakpoint
CREATE UNIQUE INDEX `sale_order_invoice_number_unique` ON `sale_order` (`invoice_number`);