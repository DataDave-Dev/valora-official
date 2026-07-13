import Database from "better-sqlite3";
import { existsSync, mkdirSync } from "node:fs";
import { basename, isAbsolute, resolve } from "node:path";

const DEFAULT_PATH = "./data/valora.sqlite";
const path = isAbsolute(process.env.SQLITE_PATH ?? DEFAULT_PATH)
  ? process.env.SQLITE_PATH
  : resolve(process.cwd(), process.env.SQLITE_PATH ?? DEFAULT_PATH);

if (!existsSync(path)) {
  console.error(`[db:backup] No existe ${path}.`);
  process.exit(1);
}

const stamp = new Date()
  .toISOString()
  .replace(/[-:]/g, "")
  .replace(/\..+$/, "")
  .replace("T", "-");
const targetDir = resolve(process.cwd(), "data", "backups");
mkdirSync(targetDir, { recursive: true });
const target = resolve(targetDir, `${basename(path, ".sqlite")}-${stamp}.sqlite`);

const db = new Database(path, { readonly: true, fileMustExist: true });
try {
  db.exec(`VACUUM INTO '${target.replace(/'/g, "''")}'`);
  console.log(`[db:backup] Copia creada en ${target}`);
} finally {
  db.close();
}
