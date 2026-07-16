import { z } from "zod";
import { createRouter, protectedQuery } from "./middleware";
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
  list: protectedQuery
    .input(
      z.object({
        kind: z.string().optional(),
        search: z.string().optional(),
        limit: z.number().min(1).max(500).optional(),
        offset: z.number().min(0).optional(),
      }).optional()
    )
    .query(async ({ input, ctx }) => {
      return findAllEntities(ctx.tenantId, input ?? {});
    }),

  byId: protectedQuery
    .input(z.object({ id: z.number() }))
    .query(async ({ input, ctx }) => {
      return findEntityById(input.id, ctx.tenantId);
    }),

  withDetails: protectedQuery
    .input(z.object({ id: z.number() }))
    .query(async ({ input, ctx }) => {
      return findEntityWithDetails(input.id, ctx.tenantId);
    }),

  create: protectedQuery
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
      return createEntity(ctx.tenantId, input);
    }),

  update: protectedQuery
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
      return updateEntity(id, ctx.tenantId, data);
    }),

  delete: protectedQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      return deleteEntity(input.id, ctx.tenantId);
    }),

  stats: protectedQuery.query(async ({ ctx }) => {
    return getEntityStats({ tenantId: ctx.tenantId });
  }),

  recent: protectedQuery
    .input(z.object({ limit: z.number().min(1).max(50).default(10) }).optional())
    .query(async ({ input, ctx }) => {
      return getRecentEntities(ctx.tenantId, input?.limit ?? 10);
    }),
});
