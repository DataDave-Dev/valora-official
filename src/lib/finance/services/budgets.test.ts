import Database from "better-sqlite3";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { budgetMonthFromKey } from "../domain/budget";

const JULY = budgetMonthFromKey("2026-07")!;
const JUNE = budgetMonthFromKey("2026-06")!;

/** Segundos desde epoch, que es como drizzle guarda `integer({ mode: "timestamp" })`. */
const at = (iso: string) => Math.floor(new Date(iso).getTime() / 1000);

describe("budgets service", () => {
  let tempDir = "";
  let sqlite: Database.Database;

  beforeEach(() => {
    vi.resetModules();
    delete (globalThis as { __valoraSqlite?: Database.Database }).__valoraSqlite;

    tempDir = mkdtempSync(path.join(tmpdir(), "valora-budgets-test-"));
    const sqlitePath = path.join(tempDir, "budgets.sqlite");
    process.env.SQLITE_PATH = sqlitePath;

    sqlite = new Database(sqlitePath);
    sqlite.exec(`
      CREATE TABLE catalog_categories (
        id TEXT PRIMARY KEY,
        user_id TEXT,
        kind TEXT NOT NULL,
        name TEXT NOT NULL,
        position INTEGER NOT NULL DEFAULT 0,
        is_master INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
      CREATE TABLE movements (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        type TEXT NOT NULL,
        amount REAL NOT NULL,
        currency TEXT NOT NULL,
        occurred_at INTEGER NOT NULL,
        account_id TEXT NOT NULL,
        category_id TEXT NOT NULL,
        subcategory_id TEXT,
        description TEXT NOT NULL,
        notes TEXT,
        status TEXT NOT NULL DEFAULT 'active',
        cancellation_reason TEXT,
        cancelled_at INTEGER,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
      CREATE TABLE budgets (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        scope TEXT NOT NULL,
        monthly_total REAL,
        currency TEXT NOT NULL,
        period_start INTEGER,
        period_end INTEGER,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
      CREATE UNIQUE INDEX budgets_user_period_unique ON budgets (user_id, period_start);
      CREATE TABLE budget_category_amounts (
        id TEXT PRIMARY KEY,
        budget_id TEXT NOT NULL,
        category_id TEXT NOT NULL,
        amount REAL NOT NULL,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
      CREATE UNIQUE INDEX budget_category_amounts_unique
        ON budget_category_amounts (budget_id, category_id);

      INSERT INTO catalog_categories (id,user_id,kind,name,created_at,updated_at) VALUES
        ('cat-food','u1','expense','Despensa',0,0),
        ('cat-fun','u1','expense','Ocio',0,0),
        ('cat-salary','u1','income','Nomina',0,0),
        ('cat-other','u2','expense','Ajena',0,0);

      INSERT INTO budgets (id,user_id,scope,monthly_total,currency,period_start,period_end,created_at,updated_at)
        VALUES ('budget-july','u1','category',NULL,'MXN',${at("2026-07-01T00:00:00Z")},${at("2026-07-31T23:59:59Z")},0,0);
      INSERT INTO budget_category_amounts (id,budget_id,category_id,amount,created_at,updated_at) VALUES
        ('limit-food','budget-july','cat-food',6000,0,0),
        ('limit-fun','budget-july','cat-fun',1800,0,0);
    `);
  });

  afterEach(() => {
    sqlite.close();
    rmSync(tempDir, { recursive: true, force: true });
    delete process.env.SQLITE_PATH;
  });

  function addMovement(overrides: Record<string, unknown> = {}) {
    const row = {
      id: `mov-${Math.random().toString(36).slice(2)}`,
      user_id: "u1",
      type: "expense",
      amount: 100,
      currency: "MXN",
      occurred_at: at("2026-07-10T12:00:00Z"),
      account_id: "acc-1",
      category_id: "cat-food",
      description: "Compra",
      status: "active",
      ...overrides,
    };
    sqlite
      .prepare(
        `INSERT INTO movements (id,user_id,type,amount,currency,occurred_at,account_id,category_id,description,status,created_at,updated_at)
         VALUES (@id,@user_id,@type,@amount,@currency,@occurred_at,@account_id,@category_id,@description,@status,0,0)`,
      )
      .run(row);
  }

  it("sums active expense movements per category inside the period", async () => {
    addMovement({ amount: 1200 });
    addMovement({ amount: 300 });
    addMovement({ amount: 500, category_id: "cat-fun" });

    const { getBudgetForMonth } = await import("./budgets");
    const budget = await getBudgetForMonth("u1", JULY);

    const spent = Object.fromEntries(budget!.limits.map((l) => [l.categoryId, l.spent]));
    expect(spent).toEqual({ "cat-food": 1500, "cat-fun": 500 });
  });

  it("excludes cancelled movements from consumption", async () => {
    addMovement({ amount: 1000 });
    addMovement({ amount: 400, status: "cancelled" });

    const { getBudgetForMonth } = await import("./budgets");
    const budget = await getBudgetForMonth("u1", JULY);

    expect(budget!.limits.find((l) => l.categoryId === "cat-food")!.spent).toBe(1000);
  });

  it("excludes income movements and movements outside the period", async () => {
    addMovement({ amount: 900 });
    addMovement({ amount: 5000, type: "income" });
    addMovement({ amount: 7000, occurred_at: at("2026-06-30T23:00:00Z") });
    addMovement({ amount: 8000, occurred_at: at("2026-08-01T00:30:00Z") });

    const { getBudgetForMonth } = await import("./budgets");
    const budget = await getBudgetForMonth("u1", JULY);

    expect(budget!.limits.find((l) => l.categoryId === "cat-food")!.spent).toBe(900);
  });

  it("keeps other currencies out of consumption and reports them separately", async () => {
    addMovement({ amount: 1000 });
    addMovement({ amount: 250, currency: "USD" });
    addMovement({ amount: 50, currency: "USD" });

    const { getBudgetForMonth } = await import("./budgets");
    const budget = await getBudgetForMonth("u1", JULY);

    expect(budget!.limits.find((l) => l.categoryId === "cat-food")!.spent).toBe(1000);
    expect(budget!.spendingInOtherCurrencies).toEqual([{ currency: "USD", total: 300 }]);
  });

  it("does not leak another user's movements into consumption", async () => {
    addMovement({ amount: 1000 });
    addMovement({ amount: 9999, user_id: "u2" });

    const { getBudgetForMonth } = await import("./budgets");
    const budget = await getBudgetForMonth("u1", JULY);

    expect(budget!.limits.find((l) => l.categoryId === "cat-food")!.spent).toBe(1000);
  });

  it("returns null for a month without a budget and writes nothing", async () => {
    const { getBudgetForMonth } = await import("./budgets");

    const before = sqlite.prepare("SELECT COUNT(*) c FROM budgets").get() as { c: number };
    expect(await getBudgetForMonth("u1", JUNE)).toBeNull();
    const after = sqlite.prepare("SELECT COUNT(*) c FROM budgets").get() as { c: number };

    expect(after.c).toBe(before.c);
  });

  it("refuses to budget an income category", async () => {
    const { upsertBudgetLimit } = await import("./budgets");
    const result = await upsertBudgetLimit(
      "u1",
      JULY,
      { categoryId: "cat-salary", amount: 100 },
      "MXN",
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.fields).toContainEqual({
        field: "categoryId",
        message: "Solo puedes presupuestar categorias de gasto.",
      });
    }
  });

  it("refuses a category belonging to another user", async () => {
    const { upsertBudgetLimit } = await import("./budgets");
    const result = await upsertBudgetLimit(
      "u1",
      JULY,
      { categoryId: "cat-other", amount: 100 },
      "MXN",
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.fields).toContainEqual({
        field: "categoryId",
        message: "La categoria no existe.",
      });
    }
  });

  it("updates the existing limit instead of adding a second one", async () => {
    const { upsertBudgetLimit } = await import("./budgets");
    await upsertBudgetLimit("u1", JULY, { categoryId: "cat-food", amount: 7500 }, "MXN");

    const rows = sqlite
      .prepare("SELECT amount FROM budget_category_amounts WHERE category_id = 'cat-food'")
      .all() as { amount: number }[];
    expect(rows).toEqual([{ amount: 7500 }]);
  });

  it("creates the month's budget on first limit and reuses it afterwards", async () => {
    const { upsertBudgetLimit } = await import("./budgets");
    await upsertBudgetLimit("u1", JUNE, { categoryId: "cat-food", amount: 500 }, "MXN");
    await upsertBudgetLimit("u1", JUNE, { categoryId: "cat-fun", amount: 300 }, "MXN");

    const rows = sqlite
      .prepare("SELECT COUNT(*) c FROM budgets WHERE user_id='u1' AND period_start=?")
      .get(at("2026-06-01T00:00:00Z")) as { c: number };
    expect(rows.c).toBe(1);
  });

  it("copies only the confirmed limits from the previous month", async () => {
    const { copyBudgetFromPreviousMonth, getBudgetForMonth } = await import("./budgets");
    const august = budgetMonthFromKey("2026-08")!;

    const result = await copyBudgetFromPreviousMonth("u1", august, ["cat-food"]);
    expect(result.ok).toBe(true);

    const copied = await getBudgetForMonth("u1", august);
    expect(copied!.limits.map((l) => l.categoryId)).toEqual(["cat-food"]);
    expect(copied!.limits[0].amount).toBe(6000);
  });

  it("refuses to copy over a month that already has a budget", async () => {
    const { copyBudgetFromPreviousMonth } = await import("./budgets");
    // Julio ya existe en el seed, y su mes anterior (junio) no tiene presupuesto.
    const result = await copyBudgetFromPreviousMonth("u1", JULY, ["cat-food"]);
    expect(result.ok).toBe(false);
  });

  it("removes a limit without touching the rest", async () => {
    const { removeBudgetLimit } = await import("./budgets");
    const result = await removeBudgetLimit("u1", JULY, "cat-fun");

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value!.limits.map((l) => l.categoryId)).toEqual(["cat-food"]);
    }
  });

  it("lists only expense categories that have no limit yet", async () => {
    const { listBudgetableCategories } = await import("./budgets");
    const available = await listBudgetableCategories("u1", JULY);

    // cat-food y cat-fun ya tienen tope; cat-salary es ingreso; cat-other es de otro usuario.
    expect(available).toEqual([]);

    const forJune = await listBudgetableCategories("u1", JUNE);
    expect(forJune.map((c) => c.id).sort()).toEqual(["cat-food", "cat-fun"]);
  });
});
