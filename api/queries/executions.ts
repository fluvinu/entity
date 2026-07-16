import { getDb } from "./connection";
import { executionLogs, systemEvents } from "@db/schema";
import { eq, and, desc, count } from "drizzle-orm";
import type { InsertExecutionLog } from "@db/schema";

export async function findExecutionsByEntity(entityId: number, tenantId: number, limit = 50) {
  return getDb()
    .select()
    .from(executionLogs)
    .where(and(eq(executionLogs.entityId, entityId), eq(executionLogs.tenantId, tenantId)))
    .orderBy(desc(executionLogs.createdAt))
    .limit(limit);
}

export async function findExecutionById(id: number, tenantId: number) {
  return getDb().query.executionLogs.findFirst({
    where: and(eq(executionLogs.id, id), eq(executionLogs.tenantId, tenantId)),
  });
}

export async function createExecutionLog(tenantId: number, data: Omit<InsertExecutionLog, "tenantId">) {
  const db = getDb();
  const [{ id }] = await db
    .insert(executionLogs)
    .values({ ...data, tenantId, input: data.input ?? {} })
    .$returningId();
  return findExecutionById(id, tenantId);
}

export async function updateExecutionStatus(
  id: number,
  tenantId: number,
  status: "pending" | "running" | "completed" | "failed" | "cancelled",
  opts: { output?: Record<string, unknown>; error?: string; duration?: number } = {}
) {
  await getDb()
    .update(executionLogs)
    .set({ status, output: opts.output ?? {}, error: opts.error ?? null, duration: opts.duration ?? null })
    .where(and(eq(executionLogs.id, id), eq(executionLogs.tenantId, tenantId)));
  return findExecutionById(id, tenantId);
}

export async function getExecutionStats(tenantId: number) {
  const db = getDb();
  const where = eq(executionLogs.tenantId, tenantId);
  const [totalResult, statusResult] = await Promise.all([
    db.select({ value: count() }).from(executionLogs).where(where),
    db
      .select({ status: executionLogs.status, count: count() })
      .from(executionLogs)
      .where(where)
      .groupBy(executionLogs.status),
  ]);
  return { total: totalResult[0]?.value ?? 0, byStatus: statusResult };
}

export async function getUnprocessedEvents(tenantId: number, limit = 50) {
  return getDb()
    .select()
    .from(systemEvents)
    .where(and(eq(systemEvents.processed, 0), eq(systemEvents.tenantId, tenantId)))
    .orderBy(systemEvents.createdAt)
    .limit(limit);
}

export async function markEventProcessed(id: number, tenantId: number) {
  await getDb()
    .update(systemEvents)
    .set({ processed: 1 })
    .where(and(eq(systemEvents.id, id), eq(systemEvents.tenantId, tenantId)));
  return { success: true };
}

export async function getRecentEvents(tenantId: number, limit = 20) {
  return getDb()
    .select()
    .from(systemEvents)
    .where(eq(systemEvents.tenantId, tenantId))
    .orderBy(desc(systemEvents.createdAt))
    .limit(limit);
}
