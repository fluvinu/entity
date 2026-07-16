import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import type { TrpcContext } from "./context";

const t = initTRPC.context<TrpcContext>().create({
  transformer: superjson,
});

export const createRouter = t.router;

const enforceTenantId = t.middleware(({ ctx, next }) => {
  if (!ctx.tenantId) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Missing x-tenant-id header",
    });
  }
  return next({
    ctx: {
      tenantId: ctx.tenantId,
    },
  });
});

export const publicQuery = t.procedure.use(enforceTenantId);
