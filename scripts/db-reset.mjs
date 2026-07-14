import Database from "better-sqlite3";
import { existsSync, rmSync } from "node:fs";
import { isAbsolute, resolve } from "node:path";
import { spawnSync } from "node:child_process";

const DEFAULT_PATH = "./data/valora.sqlite";

const path = isAbsolute(process.env.SQLITE_PATH ?? DEFAULT_PATH)
  ? process.env.SQLITE_PATH
  : resolve(process.cwd(), process.env.SQLITE_PATH ?? DEFAULT_PATH);

if (!existsSync(path)) {
  console.error(`[db:reset] No existe ${path}, nada que resetear.`);
  process.exit(0);
}

try {
  Database(path).close();
} catch {
  // best-effort: el archivo podria no ser una DB valida
}

for (const suffix of ["", "-journal", "-wal", "-shm"]) {
  const p = path + suffix;
  if (existsSync(p)) {
    rmSync(p, { force: true });
    console.log(`[db:reset] Eliminado ${p}`);
  }
}

console.log("[db:reset] Reaplicando migraciones...");
const migrate = spawnSync("pnpm", ["db:migrate"], { stdio: "inherit" });
if (migrate.status !== 0) {
  process.exit(migrate.status ?? 1);
}

console.log("[db:reset] Sembrando catalogo maestro...");
const seed = spawnSync("node", ["scripts/seed-master-catalog.mjs"], {
  stdio: "inherit",
  env: { ...process.env, SKIP_MIGRATE: "1" },
});
process.exit(seed.status ?? 0);
