import { getDb } from "./connection";
import { entities, entityBehaviors, entityRoles, entityRelations } from "@db/schema";
import { eq, like, and, desc, count } from "drizzle-orm";
import type { InsertEntity } from "@db/schema";

/**
 * Entity Query Functions
 * Everything is an Entity. All queries are scoped to a tenant.
 */

type TenantScope = { tenantId: number };

// ─── CRUD Operations ───

export async function findAllEntities(
  tenantId: number,
  opts: { kind?: string; search?: string; limit?: number; offset?: number } = {}
) {
  const db = getDb();
  const conditions = [eq(entities.tenantId, tenantId)];

  if (opts.kind) conditions.push(eq(entities.kind, opts.kind));
  if (opts.search) conditions.push(like(entities.name, `%${opts.search}%`));

  const where = and(...conditions);

  const [items, totalResult] = await Promise.all([
    db
      .select()
      .from(entities)
      .where(where)
      .orderBy(desc(entities.createdAt))
      .limit(opts.limit ?? 100)
      .offset(opts.offset ?? 0),
    db.select({ value: count() }).from(entities).where(where),
  ]);

  return { items, total: totalResult[0]?.value ?? 0 };
}

export async function findEntityById(id: number, tenantId: number) {
  return getDb().query.entities.findFirst({
    where: and(eq(entities.id, id), eq(entities.tenantId, tenantId)),
  });
}

export async function findEntityWithDetails(id: number, tenantId: number) {
  const db = getDb();
  const entity = await db.query.entities.findFirst({
    where: and(eq(entities.id, id), eq(entities.tenantId, tenantId)),
  });

  if (!entity) return null;

  const [behaviors, roles, outgoingRels, incomingRels] = await Promise.all([
    db.select().from(entityBehaviors).where(
      and(eq(entityBehaviors.entityId, id), eq(entityBehaviors.tenantId, tenantId))
    ),
    db.select().from(entityRoles).where(
      and(eq(entityRoles.entityId, id), eq(entityRoles.tenantId, tenantId))
    ),
    db
      .select({
        id: entityRelations.id,
        relation: entityRelations.relation,
        targetId: entityRelations.targetId,
        targetName: entities.name,
        targetKind: entities.kind,
        createdAt: entityRelations.createdAt,
      })
      .from(entityRelations)
      .leftJoin(entities, eq(entityRelations.targetId, entities.id))
      .where(and(eq(entityRelations.sourceId, id), eq(entityRelations.tenantId, tenantId))),
    db
      .select({
        id: entityRelations.id,
        relation: entityRelations.relation,
        sourceId: entityRelations.sourceId,
        sourceName: entities.name,
        sourceKind: entities.kind,
        createdAt: entityRelations.createdAt,
      })
      .from(entityRelations)
      .leftJoin(entities, eq(entityRelations.sourceId, entities.id))
      .where(and(eq(entityRelations.targetId, id), eq(entityRelations.tenantId, tenantId))),
  ]);

  return { ...entity, behaviors, roles, outgoingRelations: outgoingRels, incomingRelations: incomingRels };
}

export async function createEntity(tenantId: number, data: InsertEntity) {
  const db = getDb();
  const [{ id }] = await db
    .insert(entities)
    .values({
      ...data,
      tenantId,
      properties: data.properties ?? {},
      state: data.state ?? {},
      metadata: data.metadata ?? {},
    })
    .$returningId();

  return findEntityById(id, tenantId);
}

export async function updateEntity(id: number, tenantId: number, data: Partial<InsertEntity>) {
  await getDb()
    .update(entities)
    .set(data)
    .where(and(eq(entities.id, id), eq(entities.tenantId, tenantId)));

  return findEntityById(id, tenantId);
}

export async function deleteEntity(id: number, tenantId: number) {
  const db = getDb();
  // Delete in safe order (children first)
  await Promise.all([
    db.delete(entityBehaviors).where(and(eq(entityBehaviors.entityId, id), eq(entityBehaviors.tenantId, tenantId))),
    db.delete(entityRoles).where(and(eq(entityRoles.entityId, id), eq(entityRoles.tenantId, tenantId))),
    db.delete(entityRelations).where(and(eq(entityRelations.sourceId, id), eq(entityRelations.tenantId, tenantId))),
    db.delete(entityRelations).where(and(eq(entityRelations.targetId, id), eq(entityRelations.tenantId, tenantId))),
  ]);
  await db.delete(entities).where(and(eq(entities.id, id), eq(entities.tenantId, tenantId)));
  return { success: true };
}

// ─── Statistics ───

export async function getEntityStats({ tenantId }: TenantScope) {
  const db = getDb();
  const where = eq(entities.tenantId, tenantId);
  const [totalResult, kindResult] = await Promise.all([
    db.select({ value: count() }).from(entities).where(where),
    db.select({ kind: entities.kind, count: count() }).from(entities).where(where).groupBy(entities.kind),
  ]);

  return { total: totalResult[0]?.value ?? 0, byKind: kindResult };
}

export async function getRecentEntities(tenantId: number, limit = 10) {
  return getDb()
    .select()
    .from(entities)
    .where(eq(entities.tenantId, tenantId))
    .orderBy(desc(entities.createdAt))
    .limit(limit);
}
