DROP INDEX `customer_owner_phone_unique`;--> statement-breakpoint
DROP INDEX `customer_owner_name_idx`;--> statement-breakpoint
CREATE UNIQUE INDEX `customer_phone_unique` ON `customer` (`phone`);--> statement-breakpoint
CREATE INDEX `customer_name_idx` ON `customer` (`name`);