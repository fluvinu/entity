---
name: Multi-tenant architecture
description: How tenancy, auth, and data isolation are implemented in uea-platform
---

# Multi-tenant Architecture

## The rule
Every DB table (except `tenants` and `users`) has a nullable `tenant_id` column. All tRPC procedures except auth use `protectedQuery`, which injects non-null `ctx.tenantId` and `ctx.userId`. All query functions accept `tenantId` as their first argument.

**Why:** Old rows predating tenancy have `tenant_id = NULL` — the nullable column avoids data loss on migration. New rows always get a tenantId from the API layer.

**How to apply:** Any new query function must include `eq(table.tenantId, tenantId)` in its WHERE clause. Any new router procedure must use `protectedQuery` (not `publicQuery`) unless it's an auth endpoint.

## Session
JWT in an HTTP-only cookie named `uea_session`, signed with `SESSION_SECRET`. Utility in `api/lib/session.ts`: `signToken`, `verifyToken`, `makeSessionCookie`, `clearSessionCookie`, `getTokenFromRequest`.

## Auth router endpoints
`auth.register` — creates tenant + admin user, sets cookie
`auth.login` — validates workspace slug + email + password, sets cookie
`auth.logout` — clears cookie
`auth.me` — returns current user + tenant (uses `protectedQuery`)

## Frontend auth
`src/lib/auth.tsx` — `AuthProvider` (wraps app, calls `auth.me`) + `useAuth()` hook
`src/App.tsx` — `RequireAuth` component redirects unauthenticated users to `/login`
Routes `/login` and `/register` are public; everything else is protected.

## DB schema additions
`tenants` (id, name, slug UNIQUE, timestamps)
`users` (id, tenantId, email, passwordHash, role enum admin/member, timestamps)
Unique index on (tenantId, email) for users.
