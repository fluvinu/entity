import { getDb } from "./connection";
import { entityRelations, entities } from "@db/schema";
import { eq, and, count } from "drizzle-orm";
import type { InsertEntityRelation } from "@db/schema";

export async function findRelationsBySource(sourceId: number, tenantId: number) {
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
    .leftJoin(entities, eq(entityRelations.targetId, entities.id))
    .where(and(eq(entityRelations.sourceId, sourceId), eq(entityRelations.tenantId, tenantId)));
}

export async function findRelationsByTarget(targetId: number, tenantId: number) {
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
    .leftJoin(entities, eq(entityRelations.sourceId, entities.id))
    .where(and(eq(entityRelations.targetId, targetId), eq(entityRelations.tenantId, tenantId)));
}

export async function createRelation(tenantId: number, data: Omit<InsertEntityRelation, "tenantId">) {
  const db = getDb();
  const [{ id }] = await db
    .insert(entityRelations)
    .values({ ...data, tenantId })
    .$returningId();

  return db.query.entityRelations.findFirst({ where: eq(entityRelations.id, id) });
}

export async function deleteRelation(id: number, tenantId: number) {
  await getDb()
    .delete(entityRelations)
    .where(and(eq(entityRelations.id, id), eq(entityRelations.tenantId, tenantId)));
  return { success: true };
}

export async function getGraphStats(tenantId: number) {
  const db = getDb();
  const where = eq(entityRelations.tenantId, tenantId);
  const [totalResult, relationTypes] = await Promise.all([
    db.select({ value: count() }).from(entityRelations).where(where),
    db
      .select({ relation: entityRelations.relation, count: count() })
      .from(entityRelations)
      .where(where)
      .groupBy(entityRelations.relation),
  ]);
  return { totalRelations: totalResult[0]?.value ?? 0, byType: relationTypes };
}

export async function getFullGraph(tenantId: number) {
  const db = getDb();
  const [allEntities, allRelations] = await Promise.all([
    db.select().from(entities).where(eq(entities.tenantId, tenantId)),
    db.select().from(entityRelations).where(eq(entityRelations.tenantId, tenantId)),
  ]);
  return { entities: allEntities, relations: allRelations };
}
