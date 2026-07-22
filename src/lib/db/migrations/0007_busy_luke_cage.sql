-- Los presupuestos pasan de ser un singleton por usuario a uno por mes.
-- Las filas existentes se crearon sin periodo, asi que se asignan al mes de su
-- created_at: el mes en que el usuario completo el onboarding, que es el
-- presupuesto que tenia en mente al capturarlo. Asignarlas al mes actual
-- destruiria el historial de quien se registro hace meses.
--
-- El orden importa: primero el backfill, despues el indice unico. Con period_start
-- en NULL un indice unico no colisiona en SQLite, pero dos filas backfilleadas al
-- mismo mes si. Esa colision es deseable: si un usuario tuviera dos presupuestos
-- que caen en el mismo mes, CREATE UNIQUE INDEX falla, la transaccion revierte y
-- la migracion aborta en lugar de perder uno de los dos en silencio.
--
-- created_at es un entero en segundos (drizzle `integer({ mode: "timestamp" })`).
UPDATE `budgets`
SET
  `period_start` = CAST(strftime('%s', datetime(`created_at`, 'unixepoch', 'start of month')) AS INTEGER),
  `period_end` = CAST(strftime('%s', datetime(`created_at`, 'unixepoch', 'start of month', '+1 month', '-1 second')) AS INTEGER)
WHERE `period_start` IS NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `budgets_user_period_unique` ON `budgets` (`user_id`,`period_start`);
