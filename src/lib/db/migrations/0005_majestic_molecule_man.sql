CREATE TABLE `movements` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`type` text NOT NULL,
	`amount` real NOT NULL,
	`currency` text NOT NULL,
	`occurred_at` integer NOT NULL,
	`account_id` text NOT NULL,
	`category_id` text NOT NULL,
	`subcategory_id` text,
	`description` text NOT NULL,
	`notes` text,
	`status` text DEFAULT 'active' NOT NULL,
	`cancellation_reason` text,
	`cancelled_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`account_id`) REFERENCES `bank_accounts`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`category_id`) REFERENCES `catalog_categories`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`subcategory_id`) REFERENCES `catalog_subcategories`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "movements_amount_positive" CHECK("movements"."amount" > 0),
	CONSTRAINT "movements_cancellation_state" CHECK(("movements"."status" = 'active' AND "movements"."cancelled_at" IS NULL AND "movements"."cancellation_reason" IS NULL) OR ("movements"."status" = 'cancelled' AND "movements"."cancelled_at" IS NOT NULL AND length(trim("movements"."cancellation_reason")) > 0))
);
--> statement-breakpoint
CREATE INDEX `movements_user_occurred_at_idx` ON `movements` (`user_id`,`occurred_at`);--> statement-breakpoint
CREATE INDEX `movements_user_status_occurred_at_idx` ON `movements` (`user_id`,`status`,`occurred_at`);--> statement-breakpoint
CREATE INDEX `movements_user_account_occurred_at_idx` ON `movements` (`user_id`,`account_id`,`occurred_at`);--> statement-breakpoint
CREATE INDEX `movements_user_category_occurred_at_idx` ON `movements` (`user_id`,`category_id`,`occurred_at`);