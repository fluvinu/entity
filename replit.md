# uea-platform

A full-stack TypeScript entity management platform with a React + Vite frontend, Hono API backend, tRPC, and Drizzle ORM connected to a MySQL database.

## Stack

- **Frontend**: React 19, Vite, React Router v7, Tailwind CSS v4, Radix UI, TanStack Query
- **Backend**: Hono (served via Vite dev server middleware in development)
- **API layer**: tRPC
- **Database**: Drizzle ORM + MySQL (mysql2)
- **Auth**: Custom auth with Google and GitHub OAuth options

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
