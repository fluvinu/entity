import { z } from "zod";
import { createRouter, publicQuery } from "./middleware";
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
  listByEntity: publicQuery
    .input(z.object({ entityId: z.number() }))
    .query(async ({ input, ctx }) => {
      return findBehaviorsByEntity(ctx.tenantId!, input.entityId);
    }),

  byId: publicQuery
    .input(z.object({ id: z.number() }))
    .query(async ({ input, ctx }) => {
      return findBehaviorById(ctx.tenantId!, input.id);
    }),

  create: publicQuery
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
      return createBehavior(ctx.tenantId!, input);
    }),

  update: publicQuery
    .input(
      z.object({
        id: z.number(),
        name: z.string().min(1).optional(),
        behaviorType: z.string().optional(),
        config: jsonRecord.optional(),
        isActive: z.number().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { id, ...data } = input;
      return updateBehavior(ctx.tenantId!, id, data);
    }),

  delete: publicQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      return deleteBehavior(ctx.tenantId!, input.id);
    }),

  behaviorStats: publicQuery.query(async ({ ctx }) => {
    return getBehaviorStats(ctx.tenantId!);
  }),

  listRoles: publicQuery
    .input(z.object({ entityId: z.number() }))
    .query(async ({ input, ctx }) => {
      return findRolesByEntity(ctx.tenantId!, input.entityId);
    }),

  assignRole: publicQuery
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
      return assignRole(ctx.tenantId!, input);
    }),

  removeRole: publicQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      return removeRole(ctx.tenantId!, input.id);
    }),

  roleStats: publicQuery.query(async ({ ctx }) => {
    return getRoleStats(ctx.tenantId!);
  }),
});
