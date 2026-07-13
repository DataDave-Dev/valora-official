# Auth services (capa de dominio)

Capa de servicios de dominio: login, logout, resolución de sesión. Se apoya en `better-auth` pero no expone sus tipos al resto del código.

## Archivos

- `auth.ts` — `loginWithPassword()`, `logout()`. Llaman a `auth.api.*` de Better Auth y devuelven tipos de dominio propios (`LoginResult`).
- `session.ts` — `getCurrentSession()`. Lee cookies via `next/headers` y devuelve `SessionInfo | null`.

## Contratos

- `LoginResult = { ok: true, session: SessionInfo } | { ok: false, error: AuthFailure }` — discriminada.
- `AuthFailure = { kind: "validation_error" | "invalid_credentials" | "unverified" | "rate_limited" | "internal_error", ... }` — mapea a `AuthState` del frontend.
- `SessionInfo = { user: { id, email, emailVerified, firstAccess }, destination: "/wizard" | "/dashboard" }` — incluye el destino post-auth.

`AuthFailure` se construye en `domain/errors.ts` mapeando `APIError` de Better Auth a tipos de dominio neutrales. Asi si Better Auth cambia nombres de codigos, solo se toca `errors.ts`.
