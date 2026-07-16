import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import type { TrpcContext } from "./context";

const t = initTRPC.context<TrpcContext>().create({
  transformer: superjson,
});

export const createRouter = t.router;

/** Open to anyone — no auth required */
export const publicQuery = t.procedure;

/** Requires a valid session; injects tenantId + userId as non-null */
export const protectedQuery = t.procedure.use(({ ctx, next }) => {
  if (!ctx.userId || !ctx.tenantId) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "You must be logged in." });
  }
  return next({
    ctx: { ...ctx, userId: ctx.userId, tenantId: ctx.tenantId },
  });
});
