# Auth backend

Modulos server-side que implementan el dominio de autenticacion. Aunque el proyecto es un monolito Next.js, este backend vive separado del frontend auth para mantener fronteras explicitas.

## Estructura

```
backend/
  db/         # persistence layer — schema, cliente, migraciones
  domain/     # tipos y utilidades de dominio (session info, errores tipados)
  services/   # logica de dominio sobre Better Auth (login, logout, getSession)
  handlers/   # server actions y route handlers que envuelven servicios
  better-auth.ts  # instancia de Better Auth con Drizzle adapter
```

## Reglas de frontera

- Componentes React **no** importan nada de aqui.
- Vistas, formularios y copy auth **no** tocan DB, Drizzle ni Better Auth.
- Los servicios exponen contratos consumibles por frontend sin filtrar detalles internos.
- Los handlers traducen request/response y delegan en servicios. No contienen SQL inline.
- La persistencia solo conoce tipos de Drizzle y SQL; no conoce Next.js ni React.
- `domain/` no importa de `services/`, `handlers/`, ni de `better-auth.ts`. Es la capa mas baja y solo depende de `db/schema.ts` para tipos.

## Estado actual

- Fase 0: persistence con SQLite + Drizzle (5 tablas, migracion inicial).
- Fase 1: integracion con Better Auth.
  - Instancia unica en `better-auth.ts` con Drizzle adapter.
  - Campo custom `users.first_access` (boolean, default true) expuesto en session.
  - Email + password habilitado. Google OAuth configurado solo si `GOOGLE_CLIENT_ID` esta presente.
  - `loginAction` server action (mapea estados a `AuthState` del frontend).
  - `logoutAction` server action.
  - `GET /api/auth/session` route handler (devuelve `SessionInfo` o 401).
  - `getCurrentSession()` server-side helper para RSC.
- Fase 2: refresh + logout idempotente.
  - `POST /api/auth/refresh` fuerza DB read y re-emite cookie.
  - `POST /api/auth/logout` invalida sesion; idempotente.
- Fase 3: Google OAuth.
  - Catch-all `/api/auth/[...all]` reenvia a `auth.handler()` (sign-in social, callback, sign-up, etc.).
  - `/post-auth` resuelve el destino post-auth segun `firstAccess`.
  - Auto-creacion: Better Auth crea usuarios con `emailVerified=true` cuando Google reporta email verificado. `first_access=true` por default.
  - CSRF: `state` parameter de OAuth, generado y validado por Better Auth.
- Fase 4: recovery y verificacion de email.
  - `requireEmailVerification: true` en `emailAndPassword`. Login de cuenta no verificada devuelve estado `unverified`.
  - `requestPasswordReset({ email })` y `resetPassword({ token, newPassword })` envueltos en `services/recovery.ts`. Token invalido/expirado/consumido → `invalid_token`.
  - `resendVerificationEmail({ email })` en `services/verification.ts`. Respuesta neutra.
  - Adapter de email desacoplado: `EmailAdapter` interface con `ConsoleEmailAdapter` (dev) y `SmtpEmailAdapter` (prod). Seleccion por env en `email/index.ts`. La guia de configuracion SMTP vive en `backend/email/README.md`.
  - Rate limits (4.3): mejor auth respeta timing-attack constant-time. Los limites estrictos por IP/scope se implementan en fase 5 sobre `auth_rate_limits`.
- Fase 5: rate limiting, logging, integracion frontend.
  - Rate limits: `services/rate-limit.ts` sobre `auth_rate_limits`. Login 5/15min, recovery 3/h, verify 3/h. Keys con `email:ip`.
  - Logging estructurado: `lib/log.ts` emite JSON, redacta campos sensibles (`password`, `token`, `session`, etc.).
  - Frontend integrado: `useActionState` en lugar de setTimeout mocks. Google navega a `/api/auth/sign-in/google?callbackURL=/post-auth`. Unverified resend via `resendVerificationAction`. Recovery con dos modos (email + reset) en `/recuperar-contrasena`.

## Variables de entorno

- `BETTER_AUTH_SECRET` — obligatorio en produccion. Si falta, se usa un secreto de desarrollo y se loguea un warning al construir/arrancar.
- `BETTER_AUTH_URL` — base URL. Default `http://localhost:3000`.
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` — si estan presentes, se configura el provider `google`.
- `SQLITE_PATH` — override de la ruta SQLite. Default `./data/valora.sqlite`.

## Lo que viene

- Fase 5: rate limiting sobre `auth_rate_limits`, errores estandarizados, reemplazo de mocks en frontend.
