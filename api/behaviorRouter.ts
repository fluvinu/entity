import { z } from "zod";
import { createRouter, protectedQuery } from "./middleware";
import {
  findBehaviorsByEntity,
  findBehaviorById,
  createBehavior,
  updateBehavior,
  deleteBehavior,
  getBehaviorStats,
  assignRole,
  removeRole,
  findRolesByEntity,
  getRoleStats,
} from "./queries/behaviors";

const jsonRecord = z.record(z.string(), z.unknown());

export const behaviorRouter = createRouter({
  listByEntity: protectedQuery
    .input(z.object({ entityId: z.number() }))
    .query(async ({ input, ctx }) => {
      return findBehaviorsByEntity(input.entityId, ctx.tenantId);
    }),

  byId: protectedQuery
    .input(z.object({ id: z.number() }))
    .query(async ({ input, ctx }) => {
      return findBehaviorById(input.id, ctx.tenantId);
    }),

  create: protectedQuery
    .input(
      z.object({
        entityId: z.number(),
        name: z.string().min(1),
        behaviorType: z.string().default("action"),
        config: jsonRecord.optional(),
        isActive: z.number().default(1),
      })
    )
    .mutation(async ({ input, ctx }) => {
      return createBehavior(ctx.tenantId, input);
    }),

  update: protectedQuery
    .input(
      z.object({
        id: z.number(),
        name: z.string().optional(),
        behaviorType: z.string().optional(),
        config: jsonRecord.optional(),
        isActive: z.number().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { id, ...data } = input;
      return updateBehavior(id, ctx.tenantId, data);
    }),

  delete: protectedQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      return deleteBehavior(input.id, ctx.tenantId);
    }),

  stats: protectedQuery.query(async ({ ctx }) => {
    return getBehaviorStats(ctx.tenantId);
  }),

  // ─── Roles ───

  listRolesByEntity: protectedQuery
    .input(z.object({ entityId: z.number() }))
    .query(async ({ input, ctx }) => {
      return findRolesByEntity(input.entityId, ctx.tenantId);
    }),

  assignRole: protectedQuery
    .input(
      z.object({
        entityId: z.number(),
        role: z.enum([
          "UI", "DATA", "WORKFLOW", "API", "DATABASE", "PERMISSION",
          "NOTIFICATION", "PLUGIN", "AI_TOOL", "SCHEDULER", "REPORT",
          "SEARCH_INDEX", "COMPONENT", "PAGE", "APPLICATION",
        ]),
        config: jsonRecord.optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      return assignRole(ctx.tenantId, input);
    }),

  removeRole: protectedQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      return removeRole(input.id, ctx.tenantId);
    }),

  roleStats: protectedQuery.query(async ({ ctx }) => {
    return getRoleStats(ctx.tenantId);
  }),
});
