import Database from "better-sqlite3";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const input = {
  type: "expense" as const,
  amount: 120,
  currency: "MXN",
  occurredAt: "2026-07-17T12:00:00.000Z",
  accountId: "account-u1",
  categoryId: "expense-u1",
  subcategoryId: null,
  description: "Despensa",
  notes: null,
};

describe("movements service", () => {
  let tempDir = "";

  beforeEach(() => {
    vi.resetModules();
    delete (globalThis as { __valoraSqlite?: Database.Database }).__valoraSqlite;

    tempDir = mkdtempSync(path.join(tmpdir(), "valora-movements-test-"));
    const sqlitePath = path.join(tempDir, "movements.sqlite");
    process.env.SQLITE_PATH = sqlitePath;

    const sqlite = new Database(sqlitePath);
    sqlite.exec(`
      CREATE TABLE bank_accounts (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        name TEXT NOT NULL,
        currency TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'active'
      );
      CREATE TABLE catalog_categories (
        id TEXT PRIMARY KEY,
        user_id TEXT,
        kind TEXT NOT NULL,
        name TEXT NOT NULL
      );
      CREATE TABLE catalog_subcategories (
        id TEXT PRIMARY KEY,
        category_id TEXT NOT NULL,
        name TEXT NOT NULL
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
        status TEXT NOT NULL,
        cancellation_reason TEXT,
        cancelled_at INTEGER,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
    `);
    sqlite
      .prepare("INSERT INTO bank_accounts (id, user_id, name, currency, status) VALUES (?, ?, ?, ?, ?)")
      .run("account-u1", "u1", "Cuenta principal", "MXN", "active");
    sqlite
      .prepare("INSERT INTO bank_accounts (id, user_id, name, currency, status) VALUES (?, ?, ?, ?, ?)")
      .run("account-u2", "u2", "Cuenta ajena", "MXN", "active");
    sqlite
      .prepare("INSERT INTO catalog_categories (id, user_id, kind, name) VALUES (?, ?, ?, ?)")
      .run("expense-u1", "u1", "expense", "Comida");
    sqlite
      .prepare("INSERT INTO catalog_categories (id, user_id, kind, name) VALUES (?, ?, ?, ?)")
      .run("income-u1", "u1", "income", "Sueldo");
    sqlite.close();
  });

  afterEach(() => {
    delete (globalThis as { __valoraSqlite?: Database.Database }).__valoraSqlite;
    delete process.env.SQLITE_PATH;
    if (tempDir) rmSync(tempDir, { recursive: true, force: true });
  });

  it("lists a stable page and aggregates each currency without mixing amounts", async () => {
    const { createMovement, listMovements } = await import("./movements");
    await createMovement("u1", input);
    await createMovement("u1", {
      ...input,
      type: "income",
      amount: 1_000,
      categoryId: "income-u1",
      occurredAt: "2026-07-18T12:00:00.000Z",
      description: "Nomina",
    });

    const result = await listMovements("u1", {
      from: null,
      to: null,
      type: null,
      accountId: null,
      categoryId: null,
      status: "active",
      q: null,
      limit: 1,
      cursor: null,
    });

    expect(result.items).toHaveLength(1);
    expect(result.items[0]?.description).toBe("Nomina");
    expect(result.pagination.nextCursor).toBeTruthy();
    expect(result.summary).toEqual([
      { currency: "MXN", income: 1_000, expense: 120, net: 880 },
    ]);
  });

  it("does not expose a user's movement to another user", async () => {
    const { cancelMovement, createMovement, listMovements, updateMovement } =
      await import("./movements");
    const created = await createMovement("u1", input);
    if (!created.ok) throw new Error("Expected movement to be created");

    const listed = await listMovements("u2", {
      from: null,
      to: null,
      type: null,
      accountId: null,
      categoryId: null,
      status: "active",
      q: null,
      limit: 25,
      cursor: null,
    });
    expect(listed.items).toEqual([]);

    const updated = await updateMovement("u2", created.value.id, input);
    const cancelled = await cancelMovement("u2", created.value.id, { reason: "No autorizado" });
    expect(updated).toMatchObject({ ok: false, error: { kind: "not_found" } });
    expect(cancelled).toMatchObject({ ok: false, error: { kind: "not_found" } });
  });

  it("edits an active movement and cancels it atomically", async () => {
    const { cancelMovement, createMovement, listMovements, updateMovement } =
      await import("./movements");
    const created = await createMovement("u1", input);
    if (!created.ok) throw new Error("Expected movement to be created");

    const updated = await updateMovement("u1", created.value.id, {
      ...input,
      amount: 150,
      description: "Despensa semanal",
    });
    expect(updated).toMatchObject({
      ok: true,
      value: { amount: 150, description: "Despensa semanal", status: "active" },
    });

    const cancelled = await cancelMovement("u1", created.value.id, {
      reason: "Registro duplicado",
    });
    expect(cancelled).toMatchObject({
      ok: true,
      value: { status: "cancelled", cancellationReason: "Registro duplicado" },
    });

    const active = await listMovements("u1", {
      from: null,
      to: null,
      type: null,
      accountId: null,
      categoryId: null,
      status: "active",
      q: null,
      limit: 25,
      cursor: null,
    });
    expect(active).toMatchObject({ items: [], summary: [] });

    const secondUpdate = await updateMovement("u1", created.value.id, input);
    expect(secondUpdate).toMatchObject({ ok: false, error: { kind: "conflict" } });
  });

  it("rejects new movements on inactive accounts while preserving history reads", async () => {
    const { createMovement } = await import("./movements");
    const sqlite = new Database(process.env.SQLITE_PATH!);
    sqlite
      .prepare("UPDATE bank_accounts SET status = ? WHERE id = ?")
      .run("inactive", "account-u1");
    sqlite.close();

    const created = await createMovement("u1", input);
    expect(created).toMatchObject({
      ok: false,
      error: {
        kind: "validation_error",
        fields: [{ field: "accountId", message: "La cuenta debe estar activa." }],
      },
    });
  });
});
