import { getDb } from "./connection";
import { entityRelations, entities } from "@db/schema";
import { eq, count, and } from "drizzle-orm";
import type { InsertEntityRelation } from "@db/schema";

export async function findRelationsBySource(tenantId: string, sourceId: number) {
  return getDb()
    .select({
      id: entityRelations.id,
      sourceId: entityRelations.sourceId,
      relation: entityRelations.relation,
      targetId: entityRelations.targetId,
      targetName: entities.name,
      targetKind: entities.kind,
      createdAt: entityRelations.createdAt,
    })
    .from(entityRelations)
    .leftJoin(entities, and(eq(entityRelations.targetId, entities.id), eq(entities.tenantId, tenantId)))
    .where(and(eq(entityRelations.sourceId, sourceId), eq(entityRelations.tenantId, tenantId)));
}

export async function findRelationsByTarget(tenantId: string, targetId: number) {
  return getDb()
    .select({
      id: entityRelations.id,
      sourceId: entityRelations.sourceId,
      sourceName: entities.name,
      sourceKind: entities.kind,
      relation: entityRelations.relation,
      targetId: entityRelations.targetId,
      createdAt: entityRelations.createdAt,
    })
    .from(entityRelations)
    .leftJoin(entities, and(eq(entityRelations.sourceId, entities.id), eq(entities.tenantId, tenantId)))
    .where(and(eq(entityRelations.targetId, targetId), eq(entityRelations.tenantId, tenantId)));
}

export async function createRelation(tenantId: string, data: Omit<InsertEntityRelation, "tenantId">) {
  const db = getDb();
  const [{ id }] = await db
    .insert(entityRelations)
    .values({ ...data, tenantId })
    .$returningId();

  return db.query.entityRelations.findFirst({
    where: and(eq(entityRelations.id, id), eq(entityRelations.tenantId, tenantId)),
  });
}

export async function deleteRelation(tenantId: string, id: number) {
  await getDb().delete(entityRelations).where(and(eq(entityRelations.id, id), eq(entityRelations.tenantId, tenantId)));
  return { success: true };
}

export async function findRelationById(tenantId: string, id: number) {
  return getDb().query.entityRelations.findFirst({
    where: and(eq(entityRelations.id, id), eq(entityRelations.tenantId, tenantId)),
  });
}

export async function getGraphStats(tenantId: string) {
  const db = getDb();
  const totalResult = await db.select({ value: count() }).from(entityRelations).where(eq(entityRelations.tenantId, tenantId));
  const relationTypes = await db
    .select({
      relation: entityRelations.relation,
      count: count(),
    })
    .from(entityRelations)
    .where(eq(entityRelations.tenantId, tenantId))
    .groupBy(entityRelations.relation);

  return {
    totalRelations: totalResult[0]?.value ?? 0,
    byType: relationTypes,
  };
}

export async function getFullGraph(tenantId: string) {
  const db = getDb();
  const allEntities = await db.select().from(entities).where(eq(entities.tenantId, tenantId));
  const allRelations = await db.select().from(entityRelations).where(eq(entityRelations.tenantId, tenantId));
  return { entities: allEntities, relations: allRelations };
}
