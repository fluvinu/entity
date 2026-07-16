import { getDb } from "./connection";
import { entityBehaviors, entityRoles } from "@db/schema";
import { eq, count, and } from "drizzle-orm";
import type { InsertEntityBehavior, InsertEntityRole } from "@db/schema";

export async function findBehaviorsByEntity(tenantId: string, entityId: number) {
  return getDb()
    .select()
    .from(entityBehaviors)
    .where(and(eq(entityBehaviors.entityId, entityId), eq(entityBehaviors.tenantId, tenantId)));
}

export async function findBehaviorById(tenantId: string, id: number) {
  return getDb().query.entityBehaviors.findFirst({
    where: and(eq(entityBehaviors.id, id), eq(entityBehaviors.tenantId, tenantId)),
  });
}

export async function createBehavior(tenantId: string, data: Omit<InsertEntityBehavior, "tenantId">) {
  const db = getDb();
  const [{ id }] = await db
    .insert(entityBehaviors)
    .values({
      ...data,
      tenantId,
      config: data.config ?? {},
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    .$returningId();

  return findBehaviorById(tenantId, id);
}

export async function updateBehavior(tenantId: string, id: number, data: Partial<Omit<InsertEntityBehavior, "tenantId">>) {
  await getDb()
    .update(entityBehaviors)
    .set({
      ...data,
      updatedAt: new Date(),
    })
    .where(and(eq(entityBehaviors.id, id), eq(entityBehaviors.tenantId, tenantId)));

  return findBehaviorById(tenantId, id);
}

export async function deleteBehavior(tenantId: string, id: number) {
  await getDb().delete(entityBehaviors).where(and(eq(entityBehaviors.id, id), eq(entityBehaviors.tenantId, tenantId)));
  return { success: true };
}

export async function getBehaviorStats(tenantId: string) {
  const db = getDb();
  const totalResult = await db.select({ value: count() }).from(entityBehaviors).where(eq(entityBehaviors.tenantId, tenantId));
  const typeResult = await db
    .select({
      type: entityBehaviors.behaviorType,
      count: count(),
    })
    .from(entityBehaviors)
    .where(eq(entityBehaviors.tenantId, tenantId))
    .groupBy(entityBehaviors.behaviorType);

  return {
    total: totalResult[0]?.value ?? 0,
    byType: typeResult,
  };
}

export async function findRolesByEntity(tenantId: string, entityId: number) {
  return getDb()
    .select()
    .from(entityRoles)
    .where(and(eq(entityRoles.entityId, entityId), eq(entityRoles.tenantId, tenantId)));
}

export async function assignRole(tenantId: string, data: Omit<InsertEntityRole, "tenantId">) {
  const db = getDb();
  const [{ id }] = await db
    .insert(entityRoles)
    .values({
      ...data,
      tenantId,
      config: data.config ?? {},
      createdAt: new Date(),
    })
    .$returningId();

  return db.query.entityRoles.findFirst({
    where: and(eq(entityRoles.id, id), eq(entityRoles.tenantId, tenantId)),
  });
}

export async function removeRole(tenantId: string, id: number) {
  await getDb().delete(entityRoles).where(and(eq(entityRoles.id, id), eq(entityRoles.tenantId, tenantId)));
  return { success: true };
}

export async function getRoleStats(tenantId: string) {
  const db = getDb();
  return db
    .select({
      role: entityRoles.role,
      count: count(),
    })
    .from(entityRoles)
    .where(eq(entityRoles.tenantId, tenantId))
    .groupBy(entityRoles.role);
}
