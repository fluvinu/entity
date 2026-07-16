import { z } from "zod";
import { createRouter, protectedQuery } from "./middleware";
import {
  findExecutionsByEntity,
  findExecutionById,
  createExecutionLog,
  updateExecutionStatus,
  getExecutionStats,
  getUnprocessedEvents,
  markEventProcessed,
  getRecentEvents,
} from "./queries/executions";

const jsonRecord = z.record(z.string(), z.unknown());

export const executionRouter = createRouter({
  listByEntity: protectedQuery
    .input(
      z.object({
        entityId: z.number(),
        limit: z.number().min(1).max(200).default(50),
      })
    )
    .query(async ({ input, ctx }) => {
      return findExecutionsByEntity(input.entityId, ctx.tenantId, input.limit);
    }),

  byId: protectedQuery
    .input(z.object({ id: z.number() }))
    .query(async ({ input, ctx }) => {
      return findExecutionById(input.id, ctx.tenantId);
    }),

  create: protectedQuery
    .input(
      z.object({
        entityId: z.number(),
        behaviorId: z.number().optional(),
        executionType: z.string().default("manual"),
        input: jsonRecord.optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      return createExecutionLog(ctx.tenantId, input);
    }),

  updateStatus: protectedQuery
    .input(
      z.object({
        id: z.number(),
        status: z.enum(["pending", "running", "completed", "failed", "cancelled"]),
        output: jsonRecord.optional(),
        error: z.string().optional(),
        duration: z.number().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { id, status, ...opts } = input;
      return updateExecutionStatus(id, ctx.tenantId, status, opts);
    }),

  stats: protectedQuery.query(async ({ ctx }) => {
    return getExecutionStats(ctx.tenantId);
  }),

  // ─── System Events ───

  unprocessedEvents: protectedQuery
    .input(z.object({ limit: z.number().min(1).max(200).default(50) }).optional())
    .query(async ({ input, ctx }) => {
      return getUnprocessedEvents(ctx.tenantId, input?.limit ?? 50);
    }),

  markEventProcessed: protectedQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      return markEventProcessed(input.id, ctx.tenantId);
    }),

  recentEvents: protectedQuery
    .input(z.object({ limit: z.number().min(1).max(100).default(20) }).optional())
    .query(async ({ input, ctx }) => {
      return getRecentEvents(ctx.tenantId, input?.limit ?? 20);
    }),
});
