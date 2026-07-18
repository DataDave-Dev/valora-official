import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname, isAbsolute, resolve } from "node:path";
import * as schema from "./schema";

type Db = BetterSQLite3Database<typeof schema>;

/**
 * Transaction handle passed to `db.transaction(...)`. Services that need to
 * compose into a caller's transaction take this instead of calling `getDb()`.
 */
type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

const DEFAULT_SQLITE_PATH = "./data/valora.sqlite";

function resolveSqlitePath(): string {
  const raw = process.env.SQLITE_PATH ?? DEFAULT_SQLITE_PATH;
  return isAbsolute(raw) ? raw : resolve(process.cwd(), raw);
}

function openDatabase(): Database.Database {
  const path = resolveSqlitePath();
  mkdirSync(dirname(path), { recursive: true });

  const sqlite = new Database(path);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  sqlite.pragma("synchronous = NORMAL");
  sqlite.pragma("busy_timeout = 5000");

  return sqlite;
}

const globalForDb = globalThis as unknown as {
  __valoraSqlite?: Database.Database;
};

function getSqlite(): Database.Database {
  if (!globalForDb.__valoraSqlite) {
    globalForDb.__valoraSqlite = openDatabase();
  }
  return globalForDb.__valoraSqlite;
}

let _db: Db | null = null;

export function getDb(): Db {
  if (!_db) {
    _db = drizzle(getSqlite(), { schema, logger: false });
  }
  return _db;
}

export type { Db, Tx };
export { schema };
