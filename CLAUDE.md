# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

Package manager is **pnpm** (see `pnpm-workspace.yaml`). Node 20+.

```bash
pnpm dev                 # Next.js dev server on :3000
pnpm build               # production build
pnpm lint                # eslint (flat config)
pnpm typecheck           # tsc --noEmit
pnpm test:unit           # vitest, "unit" project only (node env)
pnpm storybook           # Storybook on :6006
```

Run a single unit test file or test name:

```bash
pnpm vitest run --project unit src/lib/finance/services/movements.test.ts
pnpm vitest run --project unit -t "rejects negative amount"
```

Vitest is configured with two projects (`vitest.config.ts`): `unit` (node env, matches `src/**/*.test.ts`) and `storybook` (headless Chromium via Playwright, runs `*.stories.*`). `pnpm test:unit` deliberately runs only the first — the storybook project needs browsers installed.

Database (Drizzle Kit + better-sqlite3):

```bash
pnpm db:generate   # generate migration from schema.ts
pnpm db:migrate    # apply migrations
pnpm db:studio     # Drizzle Studio
pnpm db:reset      # scripts/db-reset.mjs
pnpm db:seed       # scripts/seed-master-catalog.mjs — seeds the master catalog
pnpm db:backup     # scripts/db-backup.mjs
```

Before opening a PR: `pnpm lint && pnpm typecheck`. `main` is protected — no direct pushes, all changes via PR, Conventional Commits.

## Architecture

Next.js 16 App Router monolith, but server-side domains are kept behind explicit layer boundaries under `src/lib/`.

### Layered feature modules

`src/lib/auth/` and `src/lib/finance/` both follow the same four-layer split. This is the single most important convention in the repo:

| Layer | Owns | May not |
| --- | --- | --- |
| `domain/` | Types, validation, pure business rules | Import from any other layer; it is the lowest layer and only depends on `db/schema.ts` for types |
| `services/` | Business logic, DB access, Better Auth calls | Know about Next.js request/response |
| `handlers/` | Server actions + route handlers; translate request/response | Contain inline SQL — always delegate to services |
| `client/` | Browser-safe helpers (form state shapes, formatters) | Import anything server-side |

React components never import from `services/`, `handlers/`, or `db/`. Views and forms never touch Drizzle or Better Auth directly. Each module has a `README.md` documenting its own boundaries.

```
src/lib/
  auth/
    domain/      session, errors, profile, validation (pure)
    services/    better-auth.ts (single instance), session, profile,
                 avatar, recovery, verification, rate-limit, preferences
    handlers/    server actions (actions.ts) + route handlers
                 (session, refresh, logout, recovery, reset-password,
                  verification, profile, avatar)
    email/       EmailAdapter interface + console/smtp implementations
    client/      form-states, states (browser-safe)
  finance/
    domain/      movement, currency, countries, wizard, master-catalog
    services/    movements, catalog, currency, wizard
    handlers/    movements + movement-detail/cancel, catalog-list,
                 wizard (route/save/skip/complete)
    client/      format
  db/            schema.ts (source of truth), client.ts (getDb),
                 migrations/
  shared/        log.ts (structured JSON, redacts secrets), http-ip.ts
```

Tests live next to the code they cover (`services/movements.test.ts`), not in a separate `__tests__/` tree — except `src/components/app-shell/__tests__/`.

Note: `src/lib/auth/README.md` still describes an older `backend/` path prefix — the code has since been flattened to `src/lib/auth/*`. Trust the filesystem over that README.

### Persistence

`src/lib/db/` is shared by all modules. `schema.ts` is the single source of truth for tables; import `User`, `Session`, etc. from there rather than redefining them. Always get a connection via `getDb()` (singleton) — never `new Database(...)` elsewhere. Client sets `WAL`, `foreign_keys = ON`, `synchronous = NORMAL`, `busy_timeout = 5000`.

Migrations in `src/lib/db/migrations/` are generated, ordered, and **never edited once applied** — schema changes require a new `pnpm db:generate`.

### Auth and routing

Better Auth with the Drizzle adapter, single instance in `src/lib/auth/services/better-auth.ts`. Email+password requires verification; Google OAuth is only configured when `GOOGLE_CLIENT_ID` is present. The catch-all `/api/auth/[...all]` forwards to `auth.handler()`.

There is no middleware. Route protection lives in `src/app/(app)/layout.tsx`, which calls `getCurrentSession()` and redirects. Session carries a `destination` field driving the post-auth funnel: unauthenticated → `/login`, incomplete registration → `/registro`, first access → `/wizard`, otherwise the app shell renders. `/post-auth` resolves the same decision after OAuth callbacks.

Rate limiting is app-level, in `services/rate-limit.ts` over the `auth_rate_limits` table, keyed by `email:ip` (login 5/15min, recovery 3/h, verify 3/h). Email delivery goes through an `EmailAdapter` interface — console adapter in dev, SMTP in prod, selected by env in `email/index.ts`.

### Route groups

- `(auth)` — login, registro, recuperar-contraseña (public)
- `(app)` — dashboard, movimientos, cuentas, presupuestos, metas, reportes, configuración (session-gated, wrapped in `AuthenticatedShell`)
- `wizard` — first-run financial onboarding, multi-step, persisted server-side between steps

Routes, UI copy, and user-facing strings are **Spanish**. Code identifiers, comments, and commits are English.

## Spec-driven workflow

`openspec/` holds the spec-driven change process: `specs/` are the accepted capability specs, `changes/` holds in-flight proposals (with `changes/archive/` for completed ones). Use the `openspec-*` skills to propose, apply, sync, and archive changes. Check `openspec/changes/` before starting work — a proposal may already exist for it.
