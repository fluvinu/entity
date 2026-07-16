ALTER TABLE `entities` ADD `tenant_id` varchar(255) DEFAULT 'default-tenant' NOT NULL;--> statement-breakpoint
ALTER TABLE `entity_behaviors` ADD `tenant_id` varchar(255) DEFAULT 'default-tenant' NOT NULL;--> statement-breakpoint
ALTER TABLE `entity_relations` ADD `tenant_id` varchar(255) DEFAULT 'default-tenant' NOT NULL;--> statement-breakpoint
ALTER TABLE `entity_roles` ADD `tenant_id` varchar(255) DEFAULT 'default-tenant' NOT NULL;--> statement-breakpoint
ALTER TABLE `execution_logs` ADD `tenant_id` varchar(255) DEFAULT 'default-tenant' NOT NULL;--> statement-breakpoint
ALTER TABLE `system_events` ADD `tenant_id` varchar(255) DEFAULT 'default-tenant' NOT NULL;--> statement-breakpoint
CREATE INDEX `tenant_idx` ON `entities` (`tenant_id`);