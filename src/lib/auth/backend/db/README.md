# Persistence layer

Capa de acceso a SQLite para el dominio auth. Vive aquí todo lo que sabe de SQL: schema, cliente, migraciones, queries.

## Archivos

- `schema.ts` — definiciones Drizzle de las tablas. Fuente única de verdad.
- `client.ts` — `getDb()` devuelve un cliente Drizzle configurado. Singleton para evitar conexiones duplicadas en el mismo proceso.
- `migrations/` — SQL generado por Drizzle Kit, ordenado por timestamp.

## Convenciones

- Las queries viven aquí o en módulos hermanos que solo conozca `backend/`. Nunca en handlers ni en UI.
- Importar tipos desde `schema.ts` (`User`, `Session`, etc.) en vez de redefinirlos.
- El cliente se obtiene siempre vía `getDb()`, nunca instanciando `new Database(...)` fuera de este archivo.
- Cualquier cambio de schema genera una migración nueva con `pnpm db:generate`. No se editan migraciones ya aplicadas.

## Pragma defaults

- `journal_mode = WAL` — mejor concurrencia lectura/escritura.
- `foreign_keys = ON` — SQLite lo desactiva por defecto; lo encendemos para honrar las FK del schema.
- `synchronous = NORMAL` — equilibra durabilidad y rendimiento.
- `busy_timeout = 5000` — espera hasta 5s ante bloqueo antes de fallar.
