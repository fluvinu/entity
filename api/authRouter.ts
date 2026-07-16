import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { createRouter, publicQuery, protectedQuery } from "./middleware";
import {
  createTenant,
  createUser,
  findTenantBySlug,
  findUserByEmail,
  findUserById,
  findTenantById,
  verifyPassword,
} from "./queries/auth";
import { signToken, makeSessionCookie, clearSessionCookie } from "./lib/session";

export const authRouter = createRouter({
  /** Create a new workspace (tenant) and its first admin user */
  register: publicQuery
    .input(
      z.object({
        workspaceName: z.string().min(2, "Workspace name must be at least 2 characters"),
        workspaceSlug: z
          .string()
          .min(2)
          .max(50)
          .regex(/^[a-z0-9-]+$/, "Slug can only contain lowercase letters, numbers, and hyphens"),
        email: z.string().email(),
        password: z.string().min(8, "Password must be at least 8 characters"),
      })
    )
    .mutation(async ({ input, ctx }) => {
      // Check slug availability
      const existing = await findTenantBySlug(input.workspaceSlug);
      if (existing) {
        throw new TRPCError({ code: "CONFLICT", message: "That workspace slug is already taken." });
      }

      const tenant = await createTenant({
        name: input.workspaceName,
        slug: input.workspaceSlug,
      });
      if (!tenant) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Failed to create workspace." });

      const user = await createUser({
        email: input.email,
        password: input.password,
        tenantId: tenant.id,
        role: "admin",
      });
      if (!user) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Failed to create user." });

      const token = await signToken({ userId: user.id, tenantId: tenant.id });
      ctx.resHeaders.set("Set-Cookie", makeSessionCookie(token));

      return {
        user: { id: user.id, email: user.email, role: user.role },
        tenant: { id: tenant.id, name: tenant.name, slug: tenant.slug },
      };
    }),

  /** Log in to an existing workspace */
  login: publicQuery
    .input(
      z.object({
        workspaceSlug: z.string().min(1, "Workspace slug is required"),
        email: z.string().email(),
        password: z.string().min(1),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const tenant = await findTenantBySlug(input.workspaceSlug);
      if (!tenant) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Workspace not found." });
      }

      const user = await findUserByEmail(input.email, tenant.id);
      if (!user) {
        throw new TRPCError({ code: "UNAUTHORIZED", message: "Invalid email or password." });
      }

      const valid = await verifyPassword(input.password, user.passwordHash);
      if (!valid) {
        throw new TRPCError({ code: "UNAUTHORIZED", message: "Invalid email or password." });
      }

      const token = await signToken({ userId: user.id, tenantId: tenant.id });
      ctx.resHeaders.set("Set-Cookie", makeSessionCookie(token));

      return {
        user: { id: user.id, email: user.email, role: user.role },
        tenant: { id: tenant.id, name: tenant.name, slug: tenant.slug },
      };
    }),

  /** Clear session */
  logout: publicQuery.mutation(async ({ ctx }) => {
    ctx.resHeaders.set("Set-Cookie", clearSessionCookie());
    return { ok: true };
  }),

  /** Return the currently authenticated user + tenant */
  me: protectedQuery.query(async ({ ctx }) => {
    const [user, tenant] = await Promise.all([
      findUserById(ctx.userId),
      findTenantById(ctx.tenantId),
    ]);
    if (!user || !tenant) {
      throw new TRPCError({ code: "UNAUTHORIZED", message: "Session invalid." });
    }
    return {
      user: { id: user.id, email: user.email, role: user.role },
      tenant: { id: tenant.id, name: tenant.name, slug: tenant.slug },
    };
  }),
});
