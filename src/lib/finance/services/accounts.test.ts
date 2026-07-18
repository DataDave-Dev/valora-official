import Database from "better-sqlite3";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const input = {
  type: "debit" as const,
  name: "Nomina",
  institution: "BBVA",
  currency: "MXN",
  alias: "Principal",
  lastFourDigits: "1234",
  notes: null,
  currentBalance: 1500,
  initialBalance: 1000,
  statementBalance: null,
  creditLimit: null,
  statementClosingDay: null,
  paymentDueDay: null,
  minimumPayment: null,
  paymentToAvoidInterest: null,
  interestRate: null,
  annualFee: null,
};

describe("accounts service", () => {
  let tempDir = "";

  beforeEach(() => {
    vi.resetModules();
    delete (globalThis as { __valoraSqlite?: Database.Database }).__valoraSqlite;

    tempDir = mkdtempSync(path.join(tmpdir(), "valora-accounts-test-"));
    const sqlitePath = path.join(tempDir, "accounts.sqlite");
    process.env.SQLITE_PATH = sqlitePath;

    const sqlite = new Database(sqlitePath);
    sqlite.exec(`
      CREATE TABLE bank_accounts (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        type TEXT NOT NULL,
        name TEXT NOT NULL,
        institution TEXT NOT NULL,
        currency TEXT NOT NULL,
        alias TEXT,
        last_four_digits TEXT,
        notes TEXT,
        current_balance REAL,
        initial_balance REAL,
        statement_balance REAL,
        credit_limit REAL,
        statement_closing_day INTEGER,
        payment_due_day INTEGER,
        minimum_payment REAL,
        payment_to_avoid_interest REAL,
        interest_rate REAL,
        annual_fee REAL,
        status TEXT NOT NULL DEFAULT 'active',
        inactive_at INTEGER,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
    `);
    sqlite.close();
  });

  afterEach(() => {
    delete (globalThis as { __valoraSqlite?: Database.Database }).__valoraSqlite;
    delete process.env.SQLITE_PATH;
    if (tempDir) rmSync(tempDir, { recursive: true, force: true });
  });

  it("creates, updates and changes status only within the user's boundary", async () => {
    const {
      createAccount,
      inactivateAccount,
      listAccounts,
      reactivateAccount,
      updateAccount,
    } = await import("./accounts");

    const created = await createAccount("u1", input);
    expect(created).toMatchObject({
      ok: true,
      value: { status: "active", currency: "MXN" },
    });
    if (!created.ok) throw new Error("expected account");

    const updated = await updateAccount("u1", created.value.id, {
      ...input,
      name: "Nomina principal",
    });
    expect(updated).toMatchObject({
      ok: true,
      value: { name: "Nomina principal" },
    });

    const foreign = await updateAccount("u2", created.value.id, input);
    expect(foreign).toMatchObject({ ok: false, error: { kind: "not_found" } });

    const inactive = await inactivateAccount("u1", created.value.id);
    expect(inactive).toMatchObject({
      ok: true,
      value: { status: "inactive" },
    });

    expect(await listAccounts("u1", "active")).toEqual([]);
    expect(await listAccounts("u1", "inactive")).toHaveLength(1);

    const reactivated = await reactivateAccount("u1", created.value.id);
    expect(reactivated).toMatchObject({
      ok: true,
      value: { status: "active" },
    });
  });

  // Regression: an async transaction callback made drizzle throw "Transaction
  // function cannot return a promise", so wizard drafts were never persisted.
  it("persists every wizard draft account", async () => {
    const { listAccounts, persistWizardAccounts } = await import("./accounts");

    await persistWizardAccounts("u1", [
      { ...input, id: "tmp-1", name: "Nomina" },
      { ...input, id: "tmp-2", type: "credit", name: "TC Banorte" },
    ]);

    const rows = await listAccounts("u1", "active");
    expect(rows.map((r) => r.name).sort()).toEqual(["Nomina", "TC Banorte"]);
  });

  it("reuses the row when a wizard draft carries a persisted id", async () => {
    const { createAccount, listAccounts, persistWizardAccounts } =
      await import("./accounts");

    const created = await createAccount("u1", input);
    if (!created.ok) throw new Error("expected account");

    await persistWizardAccounts("u1", [
      { ...input, id: created.value.id, name: "Nomina renombrada" },
    ]);

    const rows = await listAccounts("u1", "all");
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      id: created.value.id,
      name: "Nomina renombrada",
    });
  });
});
