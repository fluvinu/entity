import { z } from "zod";
import { createRouter, publicQuery } from "./middleware";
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
  listByEntity: publicQuery
    .input(
      z.object({
        entityId: z.number(),
        limit: z.number().min(1).max(200).default(50),
      })
    )
    .query(async ({ input, ctx }) => {
      return findExecutionsByEntity(ctx.tenantId!, input.entityId, input.limit);
    }),

  byId: publicQuery
    .input(z.object({ id: z.number() }))
    .query(async ({ input, ctx }) => {
      return findExecutionById(ctx.tenantId!, input.id);
    }),

  create: publicQuery
    .input(
      z.object({
        entityId: z.number(),
        behaviorId: z.number().optional(),
        executionType: z.string().default("manual"),
        status: z.enum(["pending", "running", "completed", "failed", "cancelled"]).default("pending"),
        input: jsonRecord.optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      return createExecutionLog(ctx.tenantId!, input);
    }),

  updateStatus: publicQuery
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
      return updateExecutionStatus(ctx.tenantId!, id, status, opts);
    }),

  stats: publicQuery.query(async ({ ctx }) => {
    return getExecutionStats(ctx.tenantId!);
  }),

  events: publicQuery
    .input(z.object({ limit: z.number().min(1).max(200).default(50) }).optional())
    .query(async ({ input, ctx }) => {
      return getRecentEvents(ctx.tenantId!, input?.limit ?? 50);
    }),

  unprocessedEvents: publicQuery
    .input(z.object({ limit: z.number().min(1).max(200).default(100) }).optional())
    .query(async ({ input, ctx }) => {
      return getUnprocessedEvents(ctx.tenantId!, input?.limit ?? 100);
    }),

  markEventProcessed: publicQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      return markEventProcessed(ctx.tenantId!, input.id);
    }),
});
