import Database from "better-sqlite3";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("avatar service", () => {
  let tempDir = "";

  beforeEach(() => {
    vi.resetModules();
    delete (globalThis as { __valoraSqlite?: Database.Database }).__valoraSqlite;

    tempDir = mkdtempSync(path.join(tmpdir(), "valora-avatar-test-"));
    const sqlitePath = path.join(tempDir, "avatar.sqlite");
    process.env.SQLITE_PATH = sqlitePath;

    const sqlite = new Database(sqlitePath);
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
      CREATE TABLE user_avatars (
        user_id TEXT PRIMARY KEY,
        mime TEXT NOT NULL,
        bytes BLOB NOT NULL,
        updated_at INTEGER NOT NULL
      );
    `);
    sqlite
      .prepare(
        "INSERT INTO users (id, email, created_at, updated_at) VALUES ('u1', 'ana@valora.app', 0, 0)",
      )
      .run();
    sqlite.close();
  });

  afterEach(() => {
    delete (globalThis as { __valoraSqlite?: Database.Database }).__valoraSqlite;
    delete process.env.SQLITE_PATH;
    if (tempDir) rmSync(tempDir, { recursive: true, force: true });
  });

  it("stores bytes, points users.image to the avatar url, and reads back", async () => {
    const { saveAvatar, getAvatar, AVATAR_URL } = await import("./avatar");
    const { loadUserProfile } = await import("./profile");

    await saveAvatar("u1", "image/png", Buffer.from([1, 2, 3, 4]));

    const avatar = await getAvatar("u1");
    expect(avatar?.mime).toBe("image/png");
    expect(Buffer.from(avatar!.bytes).equals(Buffer.from([1, 2, 3, 4]))).toBe(true);

    const profile = await loadUserProfile("u1");
    expect(profile?.image).toBe(AVATAR_URL);
  });

  it("replaces the avatar on the second upload", async () => {
    const { saveAvatar, getAvatar } = await import("./avatar");
    await saveAvatar("u1", "image/png", Buffer.from([1]));
    await saveAvatar("u1", "image/webp", Buffer.from([9, 9]));

    const avatar = await getAvatar("u1");
    expect(avatar?.mime).toBe("image/webp");
    expect(Buffer.from(avatar!.bytes).equals(Buffer.from([9, 9]))).toBe(true);
  });

  it("returns null when the user has no avatar", async () => {
    const { getAvatar } = await import("./avatar");
    expect(await getAvatar("u1")).toBe(null);
  });
});
