import { getDb } from "./connection";
import { executionLogs, systemEvents } from "@db/schema";
import { eq, desc, count, and } from "drizzle-orm";
import type { InsertExecutionLog, InsertSystemEvent } from "@db/schema";

export async function findExecutionsByEntity(tenantId: string, entityId: number, limit = 50) {
  return getDb()
    .select()
    .from(executionLogs)
    .where(and(eq(executionLogs.entityId, entityId), eq(executionLogs.tenantId, tenantId)))
    .orderBy(desc(executionLogs.createdAt))
    .limit(limit);
}

export async function findExecutionById(tenantId: string, id: number) {
  return getDb().query.executionLogs.findFirst({
    where: and(eq(executionLogs.id, id), eq(executionLogs.tenantId, tenantId)),
  });
}

export async function createExecutionLog(tenantId: string, data: Omit<InsertExecutionLog, "tenantId">) {
  const db = getDb();
  const [{ id }] = await db
    .insert(executionLogs)
    .values({
      ...data,
      tenantId,
      input: data.input ?? {},
      createdAt: new Date(),
    })
    .$returningId();

  return findExecutionById(tenantId, id);
}

export async function updateExecutionStatus(
  tenantId: string,
  id: number,
  status: "pending" | "running" | "completed" | "failed" | "cancelled",
  opts: { output?: Record<string, unknown>; error?: string; duration?: number } = {}
) {
  await getDb()
    .update(executionLogs)
    .set({
      status,
      output: opts.output ?? {},
      error: opts.error ?? null,
      duration: opts.duration ?? null,
    })
    .where(and(eq(executionLogs.id, id), eq(executionLogs.tenantId, tenantId)));

  return findExecutionById(tenantId, id);
}

export async function getExecutionStats(tenantId: string) {
  const db = getDb();
  const totalResult = await db.select({ value: count() }).from(executionLogs).where(eq(executionLogs.tenantId, tenantId));
  const statusResult = await db
    .select({
      status: executionLogs.status,
      count: count(),
    })
    .from(executionLogs)
    .where(eq(executionLogs.tenantId, tenantId))
    .groupBy(executionLogs.status);

  return {
    total: totalResult[0]?.value ?? 0,
    byStatus: statusResult,
  };
}

export async function createSystemEvent(tenantId: string, data: Omit<InsertSystemEvent, "tenantId">) {
  const db = getDb();
  const [{ id }] = await db
    .insert(systemEvents)
    .values({
      ...data,
      tenantId,
      payload: data.payload ?? {},
      createdAt: new Date(),
    })
    .$returningId();

  return db.query.systemEvents.findFirst({
    where: and(eq(systemEvents.id, id), eq(systemEvents.tenantId, tenantId)),
  });
}

export async function getUnprocessedEvents(tenantId: string, limit = 100) {
  return getDb()
    .select()
    .from(systemEvents)
    .where(and(eq(systemEvents.processed, 0), eq(systemEvents.tenantId, tenantId)))
    .orderBy(desc(systemEvents.createdAt))
    .limit(limit);
}

export async function markEventProcessed(tenantId: string, id: number) {
  await getDb()
    .update(systemEvents)
    .set({ processed: 1 })
    .where(and(eq(systemEvents.id, id), eq(systemEvents.tenantId, tenantId)));
}

export async function getRecentEvents(tenantId: string, limit = 50) {
  return getDb()
    .select()
    .from(systemEvents)
    .where(eq(systemEvents.tenantId, tenantId))
    .orderBy(desc(systemEvents.createdAt))
    .limit(limit);
}
