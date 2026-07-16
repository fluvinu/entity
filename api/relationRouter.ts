import { z } from "zod";
import { createRouter, publicQuery } from "./middleware";
import {
  findRelationsBySource,
  findRelationsByTarget,
  createRelation,
  deleteRelation,
  getGraphStats,
  getFullGraph,
} from "./queries/relations";

export const relationRouter = createRouter({
  bySource: publicQuery
    .input(z.object({ sourceId: z.number() }))
    .query(async ({ input, ctx }) => {
      return findRelationsBySource(ctx.tenantId!, input.sourceId);
    }),

  byTarget: publicQuery
    .input(z.object({ targetId: z.number() }))
    .query(async ({ input, ctx }) => {
      return findRelationsByTarget(ctx.tenantId!, input.targetId);
    }),

  create: publicQuery
    .input(
      z.object({
        sourceId: z.number(),
        relation: z.string().min(1),
        targetId: z.number(),
        metadata: z.record(z.string(), z.unknown()).optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      return createRelation(ctx.tenantId!, input);
    }),

  delete: publicQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      return deleteRelation(ctx.tenantId!, input.id);
    }),

  stats: publicQuery.query(async ({ ctx }) => {
    return getGraphStats(ctx.tenantId!);
  }),

  fullGraph: publicQuery.query(async ({ ctx }) => {
    return getFullGraph(ctx.tenantId!);
  }),
});
