# Auth handlers (capa de transporte)

Server actions y route handlers que reciben requests del frontend y devuelven contratos auth estables. No contienen logica de dominio; delegan en `services/`.

## Archivos

- `actions.ts` — `loginAction`, `logoutAction`. Server actions invocables desde `<form action={loginAction}>` o `useActionState`. Usan `redirect()` de Next.js para mover al usuario tras login exitoso.
- `session-route.ts` — handler `GET` para `/api/auth/session`. Usado por el cliente (no server actions) para refrescar el estado de sesion sin recargar la pagina.

## Rutas montadas

- `app/api/auth/session/route.ts` — reexporta `GET` desde `session-route.ts`. Existe solo para que el routing de Next.js descubra el endpoint en la URL correcta.

## Estado del form action

`LoginFormState` es la forma del estado que `useActionState` espera. Sus kinds (`idle | validation_error | error | unverified | success`) estan alineados con `AuthState` del frontend; la fase 5 hara el puente final para que el formulario consuma este shape.
