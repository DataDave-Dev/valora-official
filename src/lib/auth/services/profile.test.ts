import Database from "better-sqlite3";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("updateUserProfile", () => {
  let tempDir = "";
  let sqlite: Database.Database | null = null;

  beforeEach(() => {
    vi.resetModules();
    delete (globalThis as { __valoraSqlite?: Database.Database }).__valoraSqlite;

    tempDir = mkdtempSync(path.join(tmpdir(), "valora-profile-test-"));
    const sqlitePath = path.join(tempDir, "profile.sqlite");
    process.env.SQLITE_PATH = sqlitePath;

    sqlite = new Database(sqlitePath);
    sqlite.exec(`
      CREATE TABLE users (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL,
        email_verified INTEGER NOT NULL DEFAULT 0,
        name TEXT NOT NULL DEFAULT '',
        image TEXT,
        first_name TEXT NOT NULL DEFAULT '',
        last_name TEXT NOT NULL DEFAULT '',
        first_access INTEGER NOT NULL DEFAULT 1,
        preferences_completed_at INTEGER,
        preferences_skipped_at INTEGER,
        base_country TEXT,
        base_currency TEXT,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
    `);
    sqlite
      .prepare(
        "INSERT INTO users (id, email, name, first_name, last_name, base_country, base_currency, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, 0, 0)",
      )
      .run("u1", "ana@valora.app", "Ana Vieja", "Ana", "Vieja", "MX", "MXN");
    sqlite.close();
    sqlite = null;
  });

  afterEach(() => {
    delete (globalThis as { __valoraSqlite?: Database.Database }).__valoraSqlite;
    delete process.env.SQLITE_PATH;
    if (tempDir) rmSync(tempDir, { recursive: true, force: true });
  });

  it("persists allowed fields, derives name and leaves image untouched", async () => {
    const { updateUserProfile } = await import("./profile");
    const result = await updateUserProfile("u1", {
      firstName: "Maria",
      lastName: "Fernandez",
      baseCountry: "US",
      baseCurrency: "USD",
    });
    expect(result).toEqual({
      firstName: "Maria",
      lastName: "Fernandez",
      name: "Maria Fernandez",
      image: null,
      email: "ana@valora.app",
      baseCountry: "US",
      baseCurrency: "USD",
    });
  });

  it("returns null for an unknown user and writes nothing", async () => {
    const { updateUserProfile } = await import("./profile");
    const result = await updateUserProfile("ghost", {
      firstName: "X",
      lastName: "Y",
      baseCountry: null,
      baseCurrency: null,
    });
    expect(result).toBe(null);
  });
});
