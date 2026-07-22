import Database from "better-sqlite3";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { WizardDraft } from "../domain/wizard";

const USER = "u1";

const draft: WizardDraft = {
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
  loans: {
    loans: [
      {
        id: "tmp-loan-1",
        name: "Auto",
        lender: "Banorte",
        currency: "MXN",
        outstandingBalance: 120000,
        startDate: "2026-01-01T00:00:00.000Z",
      },
    ],
  },
  investments: {
    investments: [
      {
        id: "tmp-inv-1",
        name: "CETES",
        investmentType: "fixed_income",
        institution: "Cetesdirecto",
        currency: "MXN",
        currentValue: 50000,
      },
    ],
  },
  budgetGoals: {
    budget: {
      scope: "both",
      currency: "MXN",
      monthlyTotal: 30000,
      categoryAmounts: [
        { categoryId: "cat-owned", amount: 5000 },
        { categoryId: "cat-foreign", amount: 999 },
      ],
    },
    goals: [
      {
        id: "tmp-goal-1",
        name: "Fondo de emergencia",
        currency: "MXN",
        targetAmount: 100000,
        linkedAccountId: "tmp-acc-1",
      },
    ],
  },
};

describe("materializeWizardDraft", () => {
  let tempDir = "";
  let sqlite: Database.Database;

  beforeEach(() => {
    vi.resetModules();
    delete (globalThis as { __valoraSqlite?: Database.Database }).__valoraSqlite;

    tempDir = mkdtempSync(path.join(tmpdir(), "valora-materialize-test-"));
    const sqlitePath = path.join(tempDir, "materialize.sqlite");
    process.env.SQLITE_PATH = sqlitePath;

    sqlite = new Database(sqlitePath);
    sqlite.exec(`
      CREATE TABLE bank_accounts (
        id TEXT PRIMARY KEY, user_id TEXT NOT NULL, type TEXT NOT NULL,
        name TEXT NOT NULL, institution TEXT NOT NULL, currency TEXT NOT NULL,
        alias TEXT, last_four_digits TEXT, notes TEXT, current_balance REAL,
        initial_balance REAL, statement_balance REAL, credit_limit REAL,
        statement_closing_day INTEGER, payment_due_day INTEGER,
        minimum_payment REAL, payment_to_avoid_interest REAL,
        interest_rate REAL, annual_fee REAL,
        status TEXT NOT NULL DEFAULT 'active', inactive_at INTEGER,
        created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
      );
      CREATE TABLE loans (
        id TEXT PRIMARY KEY, user_id TEXT NOT NULL, name TEXT NOT NULL,
        lender TEXT NOT NULL, currency TEXT NOT NULL, loan_type TEXT, notes TEXT,
        outstanding_balance REAL NOT NULL, original_amount REAL,
        interest_rate REAL, monthly_payment REAL, start_date INTEGER,
        due_date INTEGER, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
      );
      CREATE TABLE investments (
        id TEXT PRIMARY KEY, user_id TEXT NOT NULL, name TEXT NOT NULL,
        investment_type TEXT NOT NULL, institution TEXT NOT NULL,
        currency TEXT NOT NULL, risk TEXT, notes TEXT,
        current_value REAL NOT NULL, initial_amount REAL, start_date INTEGER,
        expected_return REAL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
      );
      CREATE TABLE catalog_categories (
        id TEXT PRIMARY KEY, user_id TEXT NOT NULL, name TEXT NOT NULL
      );
      CREATE TABLE budgets (
        id TEXT PRIMARY KEY, user_id TEXT NOT NULL, scope TEXT NOT NULL,
        monthly_total REAL, currency TEXT NOT NULL, period_start INTEGER,
        period_end INTEGER, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
      );
      CREATE UNIQUE INDEX budgets_user_period_unique ON budgets (user_id, period_start);
      CREATE TABLE budget_category_amounts (
        id TEXT PRIMARY KEY, budget_id TEXT NOT NULL, category_id TEXT NOT NULL,
        amount REAL NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
      );
      CREATE UNIQUE INDEX budget_category_amounts_unique
        ON budget_category_amounts(budget_id, category_id);
      CREATE TABLE savings_goals (
        id TEXT PRIMARY KEY, user_id TEXT NOT NULL, name TEXT NOT NULL,
        currency TEXT NOT NULL, notes TEXT, target_amount REAL NOT NULL,
        initial_contribution REAL, target_date INTEGER, linked_account_id TEXT,
        created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
      );
    `);
    sqlite
      .prepare("INSERT INTO catalog_categories (id, user_id, name) VALUES (?, ?, ?)")
      .run("cat-owned", USER, "Despensa");
    sqlite
      .prepare("INSERT INTO catalog_categories (id, user_id, name) VALUES (?, ?, ?)")
      .run("cat-foreign", "u2", "Ajena");
  });

  afterEach(() => {
    sqlite.close();
    delete (globalThis as { __valoraSqlite?: Database.Database }).__valoraSqlite;
    delete process.env.SQLITE_PATH;
    rmSync(tempDir, { recursive: true, force: true });
  });

  const countAll = () => ({
    accounts: (sqlite.prepare("SELECT COUNT(*) c FROM bank_accounts").get() as { c: number }).c,
    loans: (sqlite.prepare("SELECT COUNT(*) c FROM loans").get() as { c: number }).c,
    investments: (sqlite.prepare("SELECT COUNT(*) c FROM investments").get() as { c: number }).c,
    budgets: (sqlite.prepare("SELECT COUNT(*) c FROM budgets").get() as { c: number }).c,
    amounts: (sqlite.prepare("SELECT COUNT(*) c FROM budget_category_amounts").get() as { c: number }).c,
    goals: (sqlite.prepare("SELECT COUNT(*) c FROM savings_goals").get() as { c: number }).c,
  });

  it("materializes every wizard step into its real table", async () => {
    const { materializeWizardDraft } = await import("./wizard-materialize");

    const result = await materializeWizardDraft(USER, draft);

    expect(countAll()).toEqual({
      accounts: 1,
      loans: 1,
      investments: 1,
      budgets: 1,
      amounts: 1, // cat-foreign dropped: not this user's category
      goals: 1,
    });
    expect(result.counts.budgetCategoryAmounts).toBe(1);
  });

  it("rewrites draft ids so a second run updates instead of duplicating", async () => {
    const { materializeWizardDraft } = await import("./wizard-materialize");

    const first = await materializeWizardDraft(USER, draft);
    // Every tmp- id must have been replaced by the real row id.
    expect(first.draft.bankAccounts?.accounts[0]?.id).not.toMatch(/^tmp-/);
    expect(first.draft.loans?.loans[0]?.id).not.toMatch(/^tmp-/);
    expect(first.draft.investments?.investments[0]?.id).not.toMatch(/^tmp-/);
    expect(first.draft.budgetGoals?.goals[0]?.id).not.toMatch(/^tmp-/);

    // Feeding the rewritten draft back in is what a re-run/backfill does.
    await materializeWizardDraft(USER, first.draft);

    expect(countAll()).toEqual({
      accounts: 1,
      loans: 1,
      investments: 1,
      budgets: 1,
      amounts: 1,
      goals: 1,
    });
  });

  it("materializes the budget against the month onboarding is completed in", async () => {
    const { materializeWizardDraft } = await import("./wizard-materialize");
    const { currentBudgetMonth } = await import("../domain/budget");

    await materializeWizardDraft(USER, draft);

    const row = sqlite
      .prepare("SELECT period_start, period_end FROM budgets")
      .get() as { period_start: number; period_end: number };
    const month = currentBudgetMonth();

    // El periodo deja de ser NULL: el presupuesto pertenece a un mes concreto.
    expect(row.period_start).toBe(Math.floor(month.periodStart.getTime() / 1000));
    expect(row.period_end).toBe(Math.floor(month.periodEnd.getTime() / 1000));
  });

  it("resolves a goal's tmp account reference to the real row", async () => {
    const { materializeWizardDraft } = await import("./wizard-materialize");

    await materializeWizardDraft(USER, draft);

    const goal = sqlite
      .prepare("SELECT linked_account_id FROM savings_goals")
      .get() as { linked_account_id: string | null };
    const account = sqlite.prepare("SELECT id FROM bank_accounts").get() as {
      id: string;
    };

    expect(goal.linked_account_id).toBe(account.id);
  });

  it("nulls an account reference that does not resolve", async () => {
    const { materializeWizardDraft } = await import("./wizard-materialize");

    await materializeWizardDraft(USER, {
      budgetGoals: {
        goals: [
          {
            id: "tmp-goal-x",
            name: "Meta huerfana",
            currency: "MXN",
            targetAmount: 1000,
            linkedAccountId: "tmp-does-not-exist",
          },
        ],
      },
    });

    const goal = sqlite
      .prepare("SELECT linked_account_id FROM savings_goals")
      .get() as { linked_account_id: string | null };
    expect(goal.linked_account_id).toBeNull();
  });
});
