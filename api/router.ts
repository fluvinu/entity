import { createRouter, publicQuery } from "./middleware";
import { authRouter } from "./authRouter";
import { entityRouter } from "./entityRouter";
import { relationRouter } from "./relationRouter";
import { behaviorRouter } from "./behaviorRouter";
import { executionRouter } from "./executionRouter";

/**
 * Universal Entity Architecture - API Router
 * Multi-tenant: all entity operations require authentication.
 */

export const appRouter = createRouter({
  // Health check
  ping: publicQuery.query(() => ({ ok: true, ts: Date.now(), message: "UEA Platform Running" })),

  // Auth & tenant management
  auth: authRouter,

  // Entity management (protected)
  entity: entityRouter,

  // Relation graph (protected)
  relation: relationRouter,

  // Behaviors & Roles (protected)
  behavior: behaviorRouter,

  // Execution & Events (protected)
  execution: executionRouter,
});

export type AppRouter = typeof appRouter;
