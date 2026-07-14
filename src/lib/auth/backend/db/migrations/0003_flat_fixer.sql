CREATE TABLE `bank_accounts` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`type` text NOT NULL,
	`name` text NOT NULL,
	`institution` text NOT NULL,
	`currency` text NOT NULL,
	`alias` text,
	`last_four_digits` text,
	`notes` text,
	`current_balance` real,
	`initial_balance` real,
	`statement_balance` real,
	`credit_limit` real,
	`statement_closing_day` integer,
	`payment_due_day` integer,
	`minimum_payment` real,
	`payment_to_avoid_interest` real,
	`interest_rate` real,
	`annual_fee` real,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `bank_accounts_user_id_idx` ON `bank_accounts` (`user_id`);--> statement-breakpoint
CREATE TABLE `budget_category_amounts` (
	`id` text PRIMARY KEY NOT NULL,
	`budget_id` text NOT NULL,
	`category_id` text NOT NULL,
	`amount` real NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`budget_id`) REFERENCES `budgets`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`category_id`) REFERENCES `catalog_categories`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `budget_category_amounts_budget_id_idx` ON `budget_category_amounts` (`budget_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `budget_category_amounts_unique` ON `budget_category_amounts` (`budget_id`,`category_id`);--> statement-breakpoint
CREATE TABLE `budgets` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`scope` text NOT NULL,
	`monthly_total` real,
	`currency` text NOT NULL,
	`period_start` integer,
	`period_end` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `budgets_user_id_idx` ON `budgets` (`user_id`);--> statement-breakpoint
CREATE TABLE `catalog_categories` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text,
	`kind` text NOT NULL,
	`name` text NOT NULL,
	`icon` text,
	`color` text,
	`position` integer DEFAULT 0 NOT NULL,
	`is_master` integer DEFAULT false NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `catalog_categories_user_id_idx` ON `catalog_categories` (`user_id`);--> statement-breakpoint
CREATE INDEX `catalog_categories_master_idx` ON `catalog_categories` (`is_master`,`kind`);--> statement-breakpoint
CREATE TABLE `catalog_subcategories` (
	`id` text PRIMARY KEY NOT NULL,
	`category_id` text NOT NULL,
	`name` text NOT NULL,
	`position` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`category_id`) REFERENCES `catalog_categories`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `catalog_subcategories_category_id_idx` ON `catalog_subcategories` (`category_id`);--> statement-breakpoint
CREATE TABLE `financial_onboarding_progress` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`reentry_flag` integer DEFAULT true NOT NULL,
	`current_step` text DEFAULT 'country_currency' NOT NULL,
	`completed_steps` text DEFAULT '[]' NOT NULL,
	`draft_data` text DEFAULT '{}' NOT NULL,
	`finished_at` integer,
	`skipped_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `fop_user_unique` ON `financial_onboarding_progress` (`user_id`);--> statement-breakpoint
CREATE TABLE `investments` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`investment_type` text NOT NULL,
	`institution` text NOT NULL,
	`currency` text NOT NULL,
	`risk` text,
	`notes` text,
	`current_value` real NOT NULL,
	`initial_amount` real,
	`start_date` integer,
	`expected_return` real,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `investments_user_id_idx` ON `investments` (`user_id`);--> statement-breakpoint
CREATE TABLE `loans` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`lender` text NOT NULL,
	`currency` text NOT NULL,
	`loan_type` text,
	`notes` text,
	`outstanding_balance` real NOT NULL,
	`original_amount` real,
	`interest_rate` real,
	`monthly_payment` real,
	`start_date` integer,
	`due_date` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `loans_user_id_idx` ON `loans` (`user_id`);--> statement-breakpoint
CREATE TABLE `savings_goals` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`currency` text NOT NULL,
	`notes` text,
	`target_amount` real NOT NULL,
	`initial_contribution` real,
	`target_date` integer,
	`linked_account_id` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`linked_account_id`) REFERENCES `bank_accounts`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `savings_goals_user_id_idx` ON `savings_goals` (`user_id`);--> statement-breakpoint
ALTER TABLE `users` ADD `base_country` text;--> statement-breakpoint
ALTER TABLE `users` ADD `base_currency` text;