import { getDb } from "./connection";
import { entityBehaviors, entityRoles } from "@db/schema";
import { eq, and, count } from "drizzle-orm";
import type { InsertEntityBehavior, InsertEntityRole } from "@db/schema";

// ─── Behaviors ───

export async function findBehaviorsByEntity(entityId: number, tenantId: number) {
  return getDb()
    .select()
    .from(entityBehaviors)
    .where(and(eq(entityBehaviors.entityId, entityId), eq(entityBehaviors.tenantId, tenantId)));
}

export async function findBehaviorById(id: number, tenantId: number) {
  return getDb().query.entityBehaviors.findFirst({
    where: and(eq(entityBehaviors.id, id), eq(entityBehaviors.tenantId, tenantId)),
  });
}

export async function createBehavior(tenantId: number, data: Omit<InsertEntityBehavior, "tenantId">) {
  const db = getDb();
  const [{ id }] = await db
    .insert(entityBehaviors)
    .values({ ...data, tenantId, config: data.config ?? {} })
    .$returningId();
  return findBehaviorById(id, tenantId);
}

export async function updateBehavior(id: number, tenantId: number, data: Partial<InsertEntityBehavior>) {
  await getDb()
    .update(entityBehaviors)
    .set({ ...data, updatedAt: new Date() })
    .where(and(eq(entityBehaviors.id, id), eq(entityBehaviors.tenantId, tenantId)));
  return findBehaviorById(id, tenantId);
}

export async function deleteBehavior(id: number, tenantId: number) {
  await getDb()
    .delete(entityBehaviors)
    .where(and(eq(entityBehaviors.id, id), eq(entityBehaviors.tenantId, tenantId)));
  return { success: true };
}

export async function getBehaviorStats(tenantId: number) {
  const db = getDb();
  const where = eq(entityBehaviors.tenantId, tenantId);
  const [totalResult, typeResult] = await Promise.all([
    db.select({ value: count() }).from(entityBehaviors).where(where),
    db
      .select({ type: entityBehaviors.behaviorType, count: count() })
      .from(entityBehaviors)
      .where(where)
      .groupBy(entityBehaviors.behaviorType),
  ]);
  return { total: totalResult[0]?.value ?? 0, byType: typeResult };
}

// ─── Roles ───

export async function findRolesByEntity(entityId: number, tenantId: number) {
  return getDb()
    .select()
    .from(entityRoles)
    .where(and(eq(entityRoles.entityId, entityId), eq(entityRoles.tenantId, tenantId)));
}

export async function assignRole(tenantId: number, data: Omit<InsertEntityRole, "tenantId">) {
  const db = getDb();
  const [{ id }] = await db
    .insert(entityRoles)
    .values({ ...data, tenantId, config: data.config ?? {} })
    .$returningId();
  return db.query.entityRoles.findFirst({ where: eq(entityRoles.id, id) });
}

export async function removeRole(id: number, tenantId: number) {
  await getDb()
    .delete(entityRoles)
    .where(and(eq(entityRoles.id, id), eq(entityRoles.tenantId, tenantId)));
  return { success: true };
}

export async function getRoleStats(tenantId: number) {
  return getDb()
    .select({ role: entityRoles.role, count: count() })
    .from(entityRoles)
    .where(eq(entityRoles.tenantId, tenantId))
    .groupBy(entityRoles.role);
}
