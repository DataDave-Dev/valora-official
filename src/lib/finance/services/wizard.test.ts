import Database from "better-sqlite3";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("getWizardStateByUserId", () => {
  let tempDir = "";
  let sqlitePath = "";
  let sqlite: Database.Database | null = null;

  beforeEach(() => {
    vi.resetModules();
    delete (globalThis as { __valoraSqlite?: Database.Database }).__valoraSqlite;

    tempDir = mkdtempSync(path.join(tmpdir(), "valora-wizard-test-"));
    sqlitePath = path.join(tempDir, "wizard.sqlite");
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

      CREATE TABLE financial_onboarding_progress (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        reentry_flag INTEGER NOT NULL DEFAULT 1,
        current_step TEXT NOT NULL DEFAULT 'country_currency',
        completed_steps TEXT NOT NULL DEFAULT '[]',
        draft_data TEXT NOT NULL DEFAULT '{}',
        finished_at INTEGER,
        skipped_at INTEGER,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE UNIQUE INDEX fop_user_unique ON financial_onboarding_progress(user_id);
    `);
  });

  afterEach(() => {
    sqlite?.close();
    sqlite = null;
    delete (globalThis as { __valoraSqlite?: Database.Database }).__valoraSqlite;
    delete process.env.SQLITE_PATH;
    rmSync(tempDir, { recursive: true, force: true });
  });

  it("resumes exactly on last persisted pending step", async () => {
    const now = Date.now();
    sqlite!.prepare(
      `INSERT INTO users (id, email, created_at, updated_at) VALUES (?, ?, ?, ?)`,
    ).run("user-1", "user-1@example.com", now, now);
    sqlite!
      .prepare(
        `INSERT INTO financial_onboarding_progress
          (id, user_id, reentry_flag, current_step, completed_steps, draft_data, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        "progress-1",
        "user-1",
        1,
        "loans",
        JSON.stringify(["country_currency", "catalog", "bank_accounts"]),
        JSON.stringify({ loans: { loans: [] } }),
        now,
        now,
      );

    const { getWizardStateByUserId } = await import("./wizard");
    const state = await getWizardStateByUserId("user-1");

    expect(state.currentStep).toBe("loans");
    expect(state.completedSteps).toEqual([
      "country_currency",
      "catalog",
      "bank_accounts",
    ]);
    expect(state.reentryFlag).toBe(true);
  });

  it("returns clean default state when user skipped a block and no entity data exists yet", async () => {
    const { getWizardStateByUserId } = await import("./wizard");
    const state = await getWizardStateByUserId("missing-user");

    expect(state.currentStep).toBe("country_currency");
    expect(state.completedSteps).toEqual([]);
    expect(state.reentryFlag).toBe(true);
    expect(state.draft).toEqual({});
  });
});
