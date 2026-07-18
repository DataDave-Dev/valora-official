ALTER TABLE `bank_accounts` ADD `status` text DEFAULT 'active' NOT NULL;--> statement-breakpoint
ALTER TABLE `bank_accounts` ADD `inactive_at` integer;--> statement-breakpoint
CREATE INDEX `bank_accounts_user_status_name_idx` ON `bank_accounts` (`user_id`,`status`,`name`);