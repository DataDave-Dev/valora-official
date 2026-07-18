import Database from "better-sqlite3";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const USER = "u1";

vi.mock("next/headers", () => ({
  headers: async () => new Headers(),
}));

vi.mock("@/lib/auth/services/better-auth", () => ({
  auth: { api: { getSession: async () => ({ user: { id: USER } }) } },
}));

const draft = {
  bankAccounts: {
    accounts: [
      {
        id: "tmp-acc-1",
        type: "debit",
        name: "Nomina",
        institution: "Banorte",
        currency: "MXN",
      },
    ],
  },
};

describe("completeWizard", () => {
  let tempDir = "";
  let sqlite: Database.Database;

  beforeEach(() => {
    vi.resetModules();
    delete (globalThis as { __valoraSqlite?: Database.Database }).__valoraSqlite;

    tempDir = mkdtempSync(path.join(tmpdir(), "valora-complete-test-"));
    process.env.SQLITE_PATH = path.join(tempDir, "complete.sqlite");

    sqlite = new Database(process.env.SQLITE_PATH);
    sqlite.exec(`
      CREATE TABLE users (
        id TEXT PRIMARY KEY, email TEXT NOT NULL,
        email_verified INTEGER NOT NULL DEFAULT 0, name TEXT NOT NULL DEFAULT '',
        first_name TEXT NOT NULL DEFAULT '', last_name TEXT NOT NULL DEFAULT '',
        first_access INTEGER NOT NULL DEFAULT 1, preferences_completed_at INTEGER,
        preferences_skipped_at INTEGER, base_country TEXT, base_currency TEXT,
        image TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
      );
      CREATE TABLE financial_onboarding_progress (
        id TEXT PRIMARY KEY, user_id TEXT NOT NULL,
        reentry_flag INTEGER NOT NULL DEFAULT 1,
        current_step TEXT NOT NULL DEFAULT 'country_currency',
        completed_steps TEXT NOT NULL DEFAULT '[]',
        draft_data TEXT NOT NULL DEFAULT '{}', finished_at INTEGER,
        skipped_at INTEGER, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
      );
      CREATE UNIQUE INDEX fop_user_unique ON financial_onboarding_progress(user_id);
      CREATE TABLE bank_accounts (
        id TEXT PRIMARY KEY, user_id TEXT NOT NULL, type TEXT NOT NULL,
        name TEXT NOT NULL, institution TEXT NOT NULL, currency TEXT NOT NULL,
        alias TEXT, last_four_digits TEXT, notes TEXT, current_balance REAL,
        initial_balance REAL, statement_balance REAL, credit_limit REAL,
        statement_closing_day INTEGER, payment_due_day INTEGER,
        minimum_payment REAL, payment_to_avoid_interest REAL, interest_rate REAL,
        annual_fee REAL, status TEXT NOT NULL DEFAULT 'active',
        inactive_at INTEGER, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
      );
    `);

    const now = Date.now();
    sqlite
      .prepare(
        `INSERT INTO users (id, email, created_at, updated_at) VALUES (?, ?, ?, ?)`,
      )
      .run(USER, "u1@test.dev", now, now);
    sqlite
      .prepare(
        `INSERT INTO financial_onboarding_progress
         (id, user_id, current_step, completed_steps, draft_data, created_at, updated_at)
         VALUES (?, ?, 'summary', '[]', ?, ?, ?)`,
      )
      .run("fop-1", USER, JSON.stringify(draft), now, now);
  });

  afterEach(() => {
    sqlite.close();
    delete (globalThis as { __valoraSqlite?: Database.Database }).__valoraSqlite;
    delete process.env.SQLITE_PATH;
    rmSync(tempDir, { recursive: true, force: true });
  });

  const accountCount = () =>
    (sqlite.prepare("SELECT COUNT(*) c FROM bank_accounts").get() as { c: number })
      .c;

  it("materializes the draft and closes onboarding", async () => {
    const { completeWizard } = await import("./wizard");

    const result = await completeWizard();

    expect(result.ok).toBe(true);
    expect(accountCount()).toBe(1);

    const row = sqlite
      .prepare("SELECT finished_at, draft_data FROM financial_onboarding_progress")
      .get() as { finished_at: number | null; draft_data: string };
    expect(row.finished_at).not.toBeNull();
    // Draft was rewritten with the real id — this is what blocks duplicates.
    expect(JSON.parse(row.draft_data).bankAccounts.accounts[0].id).not.toMatch(
      /^tmp-/,
    );
  });

  // A direct POST to /api/finance/wizard/complete bypasses the UI redirect,
  // so the guard has to live in the service.
  it("rejects a second completion without inserting duplicates", async () => {
    const { completeWizard } = await import("./wizard");

    await completeWizard();
    const second = await completeWizard();

    expect(second).toMatchObject({ ok: false, error: { kind: "conflict" } });
    expect(accountCount()).toBe(1);
  });
});
