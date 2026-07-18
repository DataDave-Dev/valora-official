import { randomUUID } from "node:crypto";
import { and, desc, eq, gte, like, lt, lte, or, sql } from "drizzle-orm";

import { getDb } from "@/lib/db/client";
import {
  bankAccounts,
  catalogCategories,
  catalogSubcategories,
  movements,
} from "@/lib/db/schema";

import type {
  MovementCancellationInput,
  MovementFieldError,
  MovementInput,
  MovementListFilters,
} from "../domain/movement";

export type MovementFailureCode =
  | "validation_error"
  | "not_found"
  | "conflict";

export type MovementFailure = {
  kind: MovementFailureCode;
  message: string;
  fields?: MovementFieldError[];
};

export type MovementServiceResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: MovementFailure };

type MovementListItem = {
  id: string;
  type: "income" | "expense";
  amount: number;
  currency: string;
  occurredAt: Date;
  accountId: string;
  accountName: string;
  categoryId: string;
  categoryName: string;
  subcategoryId: string | null;
  subcategoryName: string | null;
  description: string;
  notes: string | null;
  status: "active" | "cancelled";
  cancellationReason: string | null;
  cancelledAt: Date | null;
};

type MovementSummary = {
  currency: string;
  income: number;
  expense: number;
  net: number;
};

function validationFailure(
  field: string,
  message: string,
): MovementServiceResult<never> {
  return {
    ok: false,
    error: { kind: "validation_error", message: "Revisa los datos del movimiento.", fields: [{ field, message }] },
  };
}

function movementWhere(
  userId: string,
  filters: MovementListFilters,
  includeCursor: boolean,
) {
  const conditions = [eq(movements.userId, userId)];
  if (filters.from) conditions.push(gte(movements.occurredAt, filters.from));
  if (filters.to) conditions.push(lte(movements.occurredAt, filters.to));
  if (filters.type) conditions.push(eq(movements.type, filters.type));
  if (filters.accountId) conditions.push(eq(movements.accountId, filters.accountId));
  if (filters.categoryId) conditions.push(eq(movements.categoryId, filters.categoryId));
  if (filters.status !== "all") conditions.push(eq(movements.status, filters.status));
  if (filters.q) {
    conditions.push(
      or(
        like(movements.description, `%${filters.q}%`),
        like(movements.notes, `%${filters.q}%`),
      )!,
    );
  }
  if (includeCursor && filters.cursor) {
    conditions.push(
      or(
        lt(movements.occurredAt, filters.cursor.occurredAt),
        and(
          eq(movements.occurredAt, filters.cursor.occurredAt),
          lt(movements.id, filters.cursor.id),
        ),
      )!,
    );
  }
  return and(...conditions);
}

async function validateReferences(
  userId: string,
  input: MovementInput,
): Promise<MovementServiceResult<null>> {
  const db = getDb();
  const [account] = await db
    .select({ currency: bankAccounts.currency, status: bankAccounts.status })
    .from(bankAccounts)
    .where(and(eq(bankAccounts.id, input.accountId), eq(bankAccounts.userId, userId)))
    .limit(1);
  if (!account) return validationFailure("accountId", "La cuenta no existe.");
  if (account.status !== "active") {
    return validationFailure("accountId", "La cuenta debe estar activa.");
  }
  if (account.currency !== input.currency) {
    return validationFailure("currency", "La moneda debe coincidir con la cuenta.");
  }

  const [category] = await db
    .select({ kind: catalogCategories.kind })
    .from(catalogCategories)
    .where(
      and(
        eq(catalogCategories.id, input.categoryId),
        eq(catalogCategories.userId, userId),
      ),
    )
    .limit(1);
  if (!category) return validationFailure("categoryId", "La categoria no existe.");
  if (category.kind !== input.type) {
    return validationFailure("categoryId", "La categoria no coincide con el tipo.");
  }

  if (input.subcategoryId) {
    const [subcategory] = await db
      .select({ id: catalogSubcategories.id })
      .from(catalogSubcategories)
      .innerJoin(
        catalogCategories,
        eq(catalogSubcategories.categoryId, catalogCategories.id),
      )
      .where(
        and(
          eq(catalogSubcategories.id, input.subcategoryId),
          eq(catalogSubcategories.categoryId, input.categoryId),
          eq(catalogCategories.userId, userId),
        ),
      )
      .limit(1);
    if (!subcategory) {
      return validationFailure("subcategoryId", "La subcategoria no pertenece a la categoria.");
    }
  }

  return { ok: true, value: null };
}

export async function listMovements(userId: string, filters: MovementListFilters) {
  const db = getDb();
  const rows = await db
    .select({
      id: movements.id,
      type: movements.type,
      amount: movements.amount,
      currency: movements.currency,
      occurredAt: movements.occurredAt,
      accountId: movements.accountId,
      accountName: bankAccounts.name,
      categoryId: movements.categoryId,
      categoryName: catalogCategories.name,
      subcategoryId: movements.subcategoryId,
      subcategoryName: catalogSubcategories.name,
      description: movements.description,
      notes: movements.notes,
      status: movements.status,
      cancellationReason: movements.cancellationReason,
      cancelledAt: movements.cancelledAt,
    })
    .from(movements)
    .innerJoin(bankAccounts, eq(movements.accountId, bankAccounts.id))
    .innerJoin(catalogCategories, eq(movements.categoryId, catalogCategories.id))
    .leftJoin(
      catalogSubcategories,
      eq(movements.subcategoryId, catalogSubcategories.id),
    )
    .where(movementWhere(userId, filters, true))
    .orderBy(desc(movements.occurredAt), desc(movements.id))
    .limit(filters.limit + 1);

  const page = rows.slice(0, filters.limit) as MovementListItem[];
  const summaryRows = await db
    .select({
      currency: movements.currency,
      income: sql<number>`coalesce(sum(case when ${movements.type} = 'income' then ${movements.amount} else 0 end), 0)`,
      expense: sql<number>`coalesce(sum(case when ${movements.type} = 'expense' then ${movements.amount} else 0 end), 0)`,
    })
    .from(movements)
    .where(movementWhere(userId, filters, false))
    .groupBy(movements.currency)
    .orderBy(movements.currency);

  const summary: MovementSummary[] = summaryRows.map((row) => ({
    currency: row.currency,
    income: Number(row.income),
    expense: Number(row.expense),
    net: Number(row.income) - Number(row.expense),
  }));
  const last = page.at(-1);

  return {
    items: page,
    summary,
    pagination: {
      nextCursor:
        rows.length > filters.limit && last
          ? `${last.occurredAt.getTime()}:${last.id}`
          : null,
    },
  };
}

export async function createMovement(
  userId: string,
  input: MovementInput,
): Promise<MovementServiceResult<typeof movements.$inferSelect>> {
  const references = await validateReferences(userId, input);
  if (!references.ok) return references;

  const now = new Date();
  const db = getDb();
  const [movement] = await db
    .insert(movements)
    .values({
      id: randomUUID(),
      userId,
      ...input,
      occurredAt: new Date(input.occurredAt),
      status: "active",
      createdAt: now,
      updatedAt: now,
    })
    .returning();
  return { ok: true, value: movement };
}

export async function updateMovement(
  userId: string,
  movementId: string,
  input: MovementInput,
): Promise<MovementServiceResult<typeof movements.$inferSelect>> {
  const db = getDb();
  const [current] = await db
    .select({ status: movements.status })
    .from(movements)
    .where(and(eq(movements.id, movementId), eq(movements.userId, userId)))
    .limit(1);
  if (!current) {
    return { ok: false, error: { kind: "not_found", message: "Movimiento no encontrado." } };
  }
  if (current.status !== "active") {
    return { ok: false, error: { kind: "conflict", message: "El movimiento esta cancelado." } };
  }

  const references = await validateReferences(userId, input);
  if (!references.ok) return references;
  const [movement] = await db
    .update(movements)
    .set({ ...input, occurredAt: new Date(input.occurredAt), updatedAt: new Date() })
    .where(
      and(
        eq(movements.id, movementId),
        eq(movements.userId, userId),
        eq(movements.status, "active"),
      ),
    )
    .returning();
  if (!movement) {
    return { ok: false, error: { kind: "conflict", message: "El movimiento ya fue cancelado." } };
  }
  return { ok: true, value: movement };
}

export async function cancelMovement(
  userId: string,
  movementId: string,
  input: MovementCancellationInput,
): Promise<MovementServiceResult<typeof movements.$inferSelect>> {
  const db = getDb();
  return db.transaction((tx) => {
    const current = tx
      .select({ status: movements.status })
      .from(movements)
      .where(and(eq(movements.id, movementId), eq(movements.userId, userId)))
      .get();
    if (!current) {
      return { ok: false, error: { kind: "not_found", message: "Movimiento no encontrado." } };
    }
    if (current.status !== "active") {
      return { ok: false, error: { kind: "conflict", message: "El movimiento ya fue cancelado." } };
    }

    const now = new Date();
    const movement = tx
      .update(movements)
      .set({
        status: "cancelled",
        cancellationReason: input.reason,
        cancelledAt: now,
        updatedAt: now,
      })
      .where(
        and(
          eq(movements.id, movementId),
          eq(movements.userId, userId),
          eq(movements.status, "active"),
        ),
      )
      .returning()
      .get();
    if (!movement) {
      return { ok: false, error: { kind: "conflict", message: "El movimiento ya fue cancelado." } };
    }
    return { ok: true, value: movement };
  });
}
