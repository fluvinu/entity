# uea-platform

A full-stack TypeScript entity management platform with a React + Vite frontend, Hono API backend, tRPC, and Drizzle ORM connected to a MySQL database.

## Stack

- **Frontend**: React 19, Vite, React Router v7, Tailwind CSS v4, Radix UI, TanStack Query
- **Backend**: Hono (served via Vite dev server middleware in development)
- **API layer**: tRPC (protected procedures enforce tenant scoping)
- **Database**: Drizzle ORM + MySQL (mysql2)
- **Auth**: JWT sessions (HTTP-only cookie via `jose`), bcrypt password hashing

## Multi-tenancy

Every resource in the system is scoped to a **tenant** (workspace). The data model:

```
Tenant → Users (admin / member)
       → Entities (scoped by tenantId)
             └── Relations, Behaviors, Roles, Execution Logs
```

- `tenants` and `users` tables added to schema
- Every other table has a `tenant_id` column
- All tRPC procedures (except auth) use `protectedQuery`, which rejects requests without a valid session and injects `ctx.tenantId` / `ctx.userId`
- Sessions are JWT tokens stored in an HTTP-only cookie (`uea_session`), signed with `SESSION_SECRET`

### Auth flow
- `POST /api/trpc/auth.register` — create workspace + admin user
- `POST /api/trpc/auth.login` — sign in to a workspace
- `GET /api/trpc/auth.me` — return current user + tenant
- `POST /api/trpc/auth.logout` — clear session cookie

### Frontend auth
- `src/lib/auth.tsx` — `AuthProvider` + `useAuth()` hook
- `src/pages/LoginPage.tsx` — sign-in form
- `src/pages/RegisterPage.tsx` — create workspace form
- `src/App.tsx` — `RequireAuth` guard wraps all non-auth routes

## Running the app

```
npm run dev
```

Runs on port **5000** (configured for Replit webview).

## Environment variables / secrets

| Key | Description |
|---|---|
| `MYSQL_URL` | MySQL connection string (e.g. `mysql://user:pass@host:port/db`) |
| `APP_ID` | Application ID (used in `api/lib/env.ts`) |
| `APP_SECRET` | Application secret (used in `api/lib/env.ts`) |

> **Note**: `DATABASE_URL` is a Replit-reserved key (PostgreSQL). This project uses `MYSQL_URL` instead.

## Database

```
npm run db:generate   # generate migration files
npm run db:migrate    # run migrations
npm run db:push       # push schema changes directly
npm run db:studio     # open Drizzle Studio
```

## Other scripts

```
npm run build    # production build (Vite + esbuild)
npm run check    # TypeScript type check
npm run lint     # ESLint
npm run test     # Vitest
npm run format   # Prettier
```

## User preferences

- Keep existing project structure and stack; do not restructure or migrate.
