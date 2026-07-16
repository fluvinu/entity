import { z } from "zod";
import { createRouter, publicQuery } from "./middleware";
import {
  findAllEntities,
  findEntityById,
  findEntityWithDetails,
  createEntity,
  updateEntity,
  deleteEntity,
  getEntityStats,
  getRecentEntities,
} from "./queries/entities";

const jsonRecord = z.record(z.string(), z.unknown());

export const entityRouter = createRouter({
  list: publicQuery
    .input(
      z.object({
        kind: z.string().optional(),
        search: z.string().optional(),
        limit: z.number().min(1).max(500).optional(),
        offset: z.number().min(0).optional(),
      }).optional()
    )
    .query(async ({ input, ctx }) => {
      return findAllEntities(ctx.tenantId!, input ?? {});
    }),

  byId: publicQuery
    .input(z.object({ id: z.number() }))
    .query(async ({ input, ctx }) => {
      return findEntityById(ctx.tenantId!, input.id);
    }),

  withDetails: publicQuery
    .input(z.object({ id: z.number() }))
    .query(async ({ input, ctx }) => {
      return findEntityWithDetails(ctx.tenantId!, input.id);
    }),

  create: publicQuery
    .input(
      z.object({
        name: z.string().min(1, "Name is required"),
        kind: z.string().default("entity"),
        version: z.string().default("1.0"),
        properties: jsonRecord.optional(),
        state: jsonRecord.optional(),
        metadata: jsonRecord.optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      return createEntity(ctx.tenantId!, input);
    }),

  update: publicQuery
    .input(
      z.object({
        id: z.number(),
        name: z.string().min(1).optional(),
        kind: z.string().optional(),
        version: z.string().optional(),
        properties: jsonRecord.optional(),
        state: jsonRecord.optional(),
        metadata: jsonRecord.optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { id, ...data } = input;
      return updateEntity(ctx.tenantId!, id, data);
    }),

  delete: publicQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      return deleteEntity(ctx.tenantId!, input.id);
    }),

  stats: publicQuery.query(async ({ ctx }) => {
    return getEntityStats(ctx.tenantId!);
  }),

  recent: publicQuery
    .input(z.object({ limit: z.number().min(1).max(50).default(10) }).optional())
    .query(async ({ input, ctx }) => {
      return getRecentEntities(ctx.tenantId!, input?.limit ?? 10);
    }),
});
