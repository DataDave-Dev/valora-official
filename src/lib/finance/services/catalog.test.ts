import Database from "better-sqlite3";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("applyCatalogCustomizations", () => {
  let tempDir = "";
  let sqlitePath = "";
  let sqlite: Database.Database | null = null;

  beforeEach(() => {
    vi.resetModules();
    delete (globalThis as { __valoraSqlite?: Database.Database }).__valoraSqlite;

    tempDir = mkdtempSync(path.join(tmpdir(), "valora-catalog-test-"));
    sqlitePath = path.join(tempDir, "catalog.sqlite");
    process.env.SQLITE_PATH = sqlitePath;

    sqlite = new Database(sqlitePath);
    sqlite.exec(`
      PRAGMA foreign_keys = ON;

      CREATE TABLE users (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL,
        email_verified INTEGER NOT NULL DEFAULT 0,
        name TEXT NOT NULL DEFAULT '',
        first_name TEXT NOT NULL DEFAULT '',
        last_name TEXT NOT NULL DEFAULT '',
        first_access INTEGER NOT NULL DEFAULT 1,
        preferences_completed_at INTEGER,
        preferences_skipped_at INTEGER,
        base_country TEXT,
        base_currency TEXT,
        image TEXT,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );

      CREATE TABLE catalog_categories (
        id TEXT PRIMARY KEY,
        user_id TEXT,
        kind TEXT NOT NULL,
        name TEXT NOT NULL,
        icon TEXT,
        color TEXT,
        position INTEGER NOT NULL DEFAULT 0,
        is_master INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE catalog_subcategories (
        id TEXT PRIMARY KEY,
        category_id TEXT NOT NULL,
        name TEXT NOT NULL,
        position INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        FOREIGN KEY (category_id) REFERENCES catalog_categories(id) ON DELETE CASCADE
      );
    `);
  });

  afterEach(() => {
    sqlite?.close();
    sqlite = null;
    delete (globalThis as { __valoraSqlite?: Database.Database }).__valoraSqlite;
    delete process.env.SQLITE_PATH;
    rmSync(tempDir, { recursive: true, force: true });
  });

  it("keeps catalog subcategories isolated per user", async () => {
    const now = Date.now();
    sqlite!.prepare(
      `INSERT INTO users (id, email, created_at, updated_at) VALUES (?, ?, ?, ?)`,
    ).run("user-a", "a@example.com", now, now);
    sqlite!.prepare(
      `INSERT INTO users (id, email, created_at, updated_at) VALUES (?, ?, ?, ?)`,
    ).run("user-b", "b@example.com", now, now);

    sqlite!
      .prepare(
        `INSERT INTO catalog_categories (id, user_id, kind, name, is_master, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run("cat-a", "user-a", "expense", "A", 0, now, now);
    sqlite!
      .prepare(
        `INSERT INTO catalog_categories (id, user_id, kind, name, is_master, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run("cat-b", "user-b", "expense", "B", 0, now, now);

    sqlite!
      .prepare(
        `INSERT INTO catalog_subcategories (id, category_id, name, position, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run("sub-a", "cat-a", "Sub A", 0, now, now);
    sqlite!
      .prepare(
        `INSERT INTO catalog_subcategories (id, category_id, name, position, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run("sub-b", "cat-b", "Sub B", 0, now, now);

    const { applyCatalogCustomizations } = await import("./catalog");
    const result = await applyCatalogCustomizations("user-a", {
      customizations: [],
      subcategoryChanges: [
        {
          id: "sub-b",
          categoryId: "cat-b",
          action: "update",
          name: "Hacked",
        },
        {
          id: "sub-b",
          categoryId: "cat-b",
          action: "delete",
        },
        {
          id: "create-foreign",
          categoryId: "cat-b",
          action: "create",
          name: "Foreign create",
        },
      ],
    });

    const foreignSub = sqlite!
      .prepare(`SELECT name FROM catalog_subcategories WHERE id = ?`)
      .get("sub-b") as { name: string } | undefined;
    const foreignCount = sqlite!
      .prepare(`SELECT COUNT(*) as count FROM catalog_subcategories WHERE category_id = ?`)
      .get("cat-b") as { count: number };

    expect(result.subcategoriesCreated).toBe(0);
    expect(result.subcategoriesUpdated).toBe(0);
    expect(result.subcategoriesDeleted).toBe(0);
    expect(foreignSub?.name).toBe("Sub B");
    expect(foreignCount.count).toBe(1);
  });

  it("still allows mutations inside own catalog", async () => {
    const now = Date.now();
    sqlite!.prepare(
      `INSERT INTO users (id, email, created_at, updated_at) VALUES (?, ?, ?, ?)`,
    ).run("user-a", "a@example.com", now, now);
    sqlite!
      .prepare(
        `INSERT INTO catalog_categories (id, user_id, kind, name, is_master, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run("cat-a", "user-a", "expense", "A", 0, now, now);
    sqlite!
      .prepare(
        `INSERT INTO catalog_subcategories (id, category_id, name, position, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run("sub-a", "cat-a", "Sub A", 0, now, now);

    const { applyCatalogCustomizations } = await import("./catalog");
    const result = await applyCatalogCustomizations("user-a", {
      customizations: [],
      subcategoryChanges: [
        {
          id: "create-own",
          categoryId: "cat-a",
          action: "create",
          name: "Nueva",
        },
        {
          id: "sub-a",
          categoryId: "cat-a",
          action: "update",
          name: "Actualizada",
        },
      ],
    });

    const ownSub = sqlite!
      .prepare(`SELECT name FROM catalog_subcategories WHERE id = ?`)
      .get("sub-a") as { name: string } | undefined;
    const ownCount = sqlite!
      .prepare(`SELECT COUNT(*) as count FROM catalog_subcategories WHERE category_id = ?`)
      .get("cat-a") as { count: number };

    expect(result.subcategoriesCreated).toBe(1);
    expect(result.subcategoriesUpdated).toBe(1);
    expect(ownSub?.name).toBe("Actualizada");
    expect(ownCount.count).toBe(2);
  });
});
