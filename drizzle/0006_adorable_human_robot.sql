CREATE TABLE `customer_credit_payment` (
	`id` text PRIMARY KEY NOT NULL,
	`customer_id` text NOT NULL,
	`created_by` text NOT NULL,
	`amount` real NOT NULL,
	`payment_method` text NOT NULL,
	`note` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`customer_id`) REFERENCES `customer`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`created_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "customer_credit_payment_amount_check" CHECK("customer_credit_payment"."amount" > 0)
);
--> statement-breakpoint
CREATE INDEX `customer_credit_payment_customer_created_idx` ON `customer_credit_payment` (`customer_id`,`created_at`);