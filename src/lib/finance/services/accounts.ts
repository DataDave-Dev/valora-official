import { randomUUID } from "node:crypto";
import { and, asc, eq } from "drizzle-orm";

import { getDb, type Tx } from "@/lib/db/client";
import { bankAccounts } from "@/lib/db/schema";

import type {
  AccountDraftInput,
  AccountFieldError,
  AccountInput,
  AccountStatus,
  AccountStatusFilter,
  AccountType,
} from "../domain/accounts";

export type AccountFailureCode =
  | "validation_error"
  | "not_found"
  | "conflict";

export type AccountFailure = {
  kind: AccountFailureCode;
  message: string;
  fields?: AccountFieldError[];
};

export type AccountServiceResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: AccountFailure };

export type AccountListItem = {
  id: string;
  type: AccountType;
  status: AccountStatus;
  name: string;
  institution: string;
  currency: string;
  alias: string | null;
  lastFourDigits: string | null;
  notes: string | null;
  currentBalance: number | null;
  initialBalance: number | null;
  statementBalance: number | null;
  creditLimit: number | null;
  statementClosingDay: number | null;
  paymentDueDay: number | null;
  minimumPayment: number | null;
  paymentToAvoidInterest: number | null;
  interestRate: number | null;
  annualFee: number | null;
  inactiveAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

function toAccountItem(
  row: typeof bankAccounts.$inferSelect,
): AccountListItem {
  return {
    id: row.id,
    type: row.type,
    status: row.status,
    name: row.name,
    institution: row.institution,
    currency: row.currency,
    alias: row.alias,
    lastFourDigits: row.lastFourDigits,
    notes: row.notes,
    currentBalance: row.currentBalance,
    initialBalance: row.initialBalance,
    statementBalance: row.statementBalance,
    creditLimit: row.creditLimit,
    statementClosingDay: row.statementClosingDay,
    paymentDueDay: row.paymentDueDay,
    minimumPayment: row.minimumPayment,
    paymentToAvoidInterest: row.paymentToAvoidInterest,
    interestRate: row.interestRate,
    annualFee: row.annualFee,
    inactiveAt: row.inactiveAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function persistableFields(input: AccountInput) {
  return {
    type: input.type,
    name: input.name,
    institution: input.institution,
    currency: input.currency,
    alias: input.alias,
    lastFourDigits: input.lastFourDigits,
    notes: input.notes,
    currentBalance: input.currentBalance,
    initialBalance: input.initialBalance,
    statementBalance: input.statementBalance,
    creditLimit: input.creditLimit,
    statementClosingDay: input.statementClosingDay,
    paymentDueDay: input.paymentDueDay,
    minimumPayment: input.minimumPayment,
    paymentToAvoidInterest: input.paymentToAvoidInterest,
    interestRate: input.interestRate,
    annualFee: input.annualFee,
  };
}

async function findOwnedAccount(userId: string, accountId: string) {
  const db = getDb();
  const rows = await db
    .select()
    .from(bankAccounts)
    .where(and(eq(bankAccounts.id, accountId), eq(bankAccounts.userId, userId)))
    .limit(1);
  return rows[0] ?? null;
}

export async function listAccounts(
  userId: string,
  status: AccountStatusFilter,
) {
  const db = getDb();
  const rows = await db
    .select()
    .from(bankAccounts)
    .where(
      status === "all"
        ? eq(bankAccounts.userId, userId)
        : and(eq(bankAccounts.userId, userId), eq(bankAccounts.status, status)),
    )
    .orderBy(
      asc(bankAccounts.status),
      asc(bankAccounts.name),
      asc(bankAccounts.institution),
    );
  return rows.map(toAccountItem);
}

export async function createAccount(
  userId: string,
  input: AccountInput,
): Promise<AccountServiceResult<AccountListItem>> {
  const db = getDb();
  const now = new Date();
  const id = randomUUID();
  await db.insert(bankAccounts).values({
    id,
    userId,
    ...persistableFields(input),
    status: "active",
    inactiveAt: null,
    createdAt: now,
    updatedAt: now,
  });
  const created = await findOwnedAccount(userId, id);
  if (!created) {
    return {
      ok: false,
      error: { kind: "conflict", message: "No pudimos crear la cuenta." },
    };
  }
  return { ok: true, value: toAccountItem(created) };
}

export async function updateAccount(
  userId: string,
  accountId: string,
  input: AccountInput,
): Promise<AccountServiceResult<AccountListItem>> {
  const existing = await findOwnedAccount(userId, accountId);
  if (!existing) {
    return {
      ok: false,
      error: { kind: "not_found", message: "La cuenta no existe." },
    };
  }
  const db = getDb();
  await db
    .update(bankAccounts)
    .set({
      ...persistableFields(input),
      updatedAt: new Date(),
    })
    .where(and(eq(bankAccounts.id, accountId), eq(bankAccounts.userId, userId)));
  const updated = await findOwnedAccount(userId, accountId);
  if (!updated) {
    return {
      ok: false,
      error: { kind: "not_found", message: "La cuenta no existe." },
    };
  }
  return { ok: true, value: toAccountItem(updated) };
}

async function changeAccountStatus(
  userId: string,
  accountId: string,
  status: AccountStatus,
): Promise<AccountServiceResult<AccountListItem>> {
  const existing = await findOwnedAccount(userId, accountId);
  if (!existing) {
    return {
      ok: false,
      error: { kind: "not_found", message: "La cuenta no existe." },
    };
  }
  const db = getDb();
  await db
    .update(bankAccounts)
    .set({
      status,
      inactiveAt: status === "inactive" ? new Date() : null,
      updatedAt: new Date(),
    })
    .where(and(eq(bankAccounts.id, accountId), eq(bankAccounts.userId, userId)));
  const updated = await findOwnedAccount(userId, accountId);
  if (!updated) {
    return {
      ok: false,
      error: { kind: "not_found", message: "La cuenta no existe." },
    };
  }
  return { ok: true, value: toAccountItem(updated) };
}

export function inactivateAccount(userId: string, accountId: string) {
  return changeAccountStatus(userId, accountId, "inactive");
}

export function reactivateAccount(userId: string, accountId: string) {
  return changeAccountStatus(userId, accountId, "active");
}

/**
 * Materializes wizard draft accounts inside a caller-owned transaction.
 *
 * Returns a draft-id -> row-id map so later wizard steps (savings goals) can
 * resolve their `tmp-...` account references to the real rows.
 */
export function persistAccountsIn(
  tx: Tx,
  userId: string,
  accounts: readonly AccountDraftInput[],
): Map<string, string> {
  const idMap = new Map<string, string>();
  const now = new Date();

  for (const account of accounts) {
    const fields = persistableFields(account);
    const draftId =
      typeof account.id === "string" && account.id.length > 0
        ? account.id
        : null;

    const existing = draftId
      ? tx
          .select({ id: bankAccounts.id })
          .from(bankAccounts)
          .where(
            and(eq(bankAccounts.id, draftId), eq(bankAccounts.userId, userId)),
          )
          .get()
      : undefined;

    if (existing) {
      tx
        .update(bankAccounts)
        .set({
          ...fields,
          status: "active",
          inactiveAt: null,
          updatedAt: now,
        })
        .where(
          and(eq(bankAccounts.id, existing.id), eq(bankAccounts.userId, userId)),
        )
        .run();
      if (draftId) idMap.set(draftId, existing.id);
      continue;
    }

    const id = randomUUID();
    tx
      .insert(bankAccounts)
      .values({
        id,
        userId,
        ...fields,
        status: "active",
        inactiveAt: null,
        createdAt: now,
        updatedAt: now,
      })
      .run();
    if (draftId) idMap.set(draftId, id);
  }

  return idMap;
}

export async function persistWizardAccounts(
  userId: string,
  accounts: readonly AccountDraftInput[],
): Promise<Map<string, string>> {
  if (accounts.length === 0) return new Map();
  // better-sqlite3 is synchronous: an async callback makes drizzle throw
  // "Transaction function cannot return a promise" and skips the rollback.
  return getDb().transaction((tx) => persistAccountsIn(tx, userId, accounts));
}
