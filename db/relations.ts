import { relations } from "drizzle-orm";
import {
  tenants,
  users,
  entities,
  entityRelations,
  entityBehaviors,
  entityRoles,
  executionLogs,
} from "./schema";

/**
 * Universal Entity Architecture - Relations
 * Multi-tenant graph structure.
 */

// Tenant -> Users / Entities
export const tenantsRelations = relations(tenants, ({ many }) => ({
  users: many(users),
  entities: many(entities),
}));

// User -> Tenant
export const usersRelations = relations(users, ({ one }) => ({
  tenant: one(tenants, {
    fields: [users.tenantId],
    references: [tenants.id],
  }),
}));

// Entity -> Relations (as source)
export const entitiesRelations = relations(entities, ({ many, one }) => ({
  tenant: one(tenants, {
    fields: [entities.tenantId],
    references: [tenants.id],
  }),
  outgoingRelations: many(entityRelations, { relationName: "source" }),
  incomingRelations: many(entityRelations, { relationName: "target" }),
  behaviors: many(entityBehaviors),
  roles: many(entityRoles),
  executions: many(executionLogs),
}));

// Relation -> Source/Target Entities
export const entityRelationsRelations = relations(entityRelations, ({ one }) => ({
  source: one(entities, {
    fields: [entityRelations.sourceId],
    references: [entities.id],
    relationName: "source",
  }),
  target: one(entities, {
    fields: [entityRelations.targetId],
    references: [entities.id],
    relationName: "target",
  }),
}));

// Behavior -> Entity
export const entityBehaviorsRelations = relations(entityBehaviors, ({ one }) => ({
  entity: one(entities, {
    fields: [entityBehaviors.entityId],
    references: [entities.id],
  }),
}));

// Role -> Entity
export const entityRolesRelations = relations(entityRoles, ({ one }) => ({
  entity: one(entities, {
    fields: [entityRoles.entityId],
    references: [entities.id],
  }),
}));

// Execution Log -> Entity
export const executionLogsRelations = relations(executionLogs, ({ one }) => ({
  entity: one(entities, {
    fields: [executionLogs.entityId],
    references: [entities.id],
  }),
}));
