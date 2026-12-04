ALTER TABLE `sale_order` ADD `pricing_tier` text DEFAULT 'retail' NOT NULL;--> statement-breakpoint
ALTER TABLE `sale_order` ADD `amount_paid` real DEFAULT 0 NOT NULL;--> statement-breakpoint
CREATE INDEX `sale_order_owner_pricing_tier_idx` ON `sale_order` (`created_by`,`pricing_tier`);