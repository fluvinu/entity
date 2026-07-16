import { z } from "zod";
import { createRouter, protectedQuery } from "./middleware";
import {
  findRelationsBySource,
  findRelationsByTarget,
  createRelation,
  deleteRelation,
  getGraphStats,
  getFullGraph,
} from "./queries/relations";

export const relationRouter = createRouter({
  bySource: protectedQuery
    .input(z.object({ sourceId: z.number() }))
    .query(async ({ input, ctx }) => {
      return findRelationsBySource(input.sourceId, ctx.tenantId);
    }),

  byTarget: protectedQuery
    .input(z.object({ targetId: z.number() }))
    .query(async ({ input, ctx }) => {
      return findRelationsByTarget(input.targetId, ctx.tenantId);
    }),

  create: protectedQuery
    .input(
      z.object({
        sourceId: z.number(),
        relation: z.string().min(1),
        targetId: z.number(),
        metadata: z.record(z.string(), z.unknown()).optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      return createRelation(ctx.tenantId, input);
    }),

  delete: protectedQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      return deleteRelation(input.id, ctx.tenantId);
    }),

  stats: protectedQuery.query(async ({ ctx }) => {
    return getGraphStats(ctx.tenantId);
  }),

  fullGraph: protectedQuery.query(async ({ ctx }) => {
    return getFullGraph(ctx.tenantId);
  }),
});
