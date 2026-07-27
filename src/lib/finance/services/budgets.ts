import { randomUUID } from "node:crypto";
import { and, asc, eq, gte, lte, ne, sql } from "drizzle-orm";

import { getDb } from "@/lib/db/client";
import {
  budgetCategoryAmounts,
  budgets,
  catalogCategories,
  movements,
} from "@/lib/db/schema";

import {
  previousBudgetMonth,
  type Budget,
  type BudgetFieldError,
  type BudgetLimit,
  type BudgetLimitInput,
  type BudgetMonth,
  type BudgetScope,
} from "../domain/budget";

export type BudgetFailureCode = "validation_error" | "not_found" | "conflict";

export type BudgetFailure = {
  kind: BudgetFailureCode;
  message: string;
  fields?: BudgetFieldError[];
};

export type BudgetServiceResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: BudgetFailure };

type SpentByCategory = Map<string, number>;

/**
 * Consumo del periodo por categoría.
 *
 * Se calcula, no se almacena: guardar un "gastado" obligaría a resincronizarlo en cada
 * alta, edición y cancelación de movimiento — y `/movimientos` permite cancelar
 * movimientos de cualquier fecha, así que la desincronización sería cuestión de tiempo.
 *
 * ponytail: cuenta solo los movimientos en la moneda del presupuesto. El gasto en otras
 * monedas se devuelve aparte, no se convierte: convertir exige tipos de cambio con fecha,
 * y un presupuesto que cambia de valor porque se movió el FX es un problema de producto.
 */
async function loadSpending(
  userId: string,
  month: BudgetMonth,
  currency: string,
): Promise<{ byCategory: SpentByCategory; otherCurrencies: { currency: string; total: number }[] }> {
  const db = getDb();

  const inPeriod = and(
    eq(movements.userId, userId),
    eq(movements.type, "expense"),
    eq(movements.status, "active"),
    gte(movements.occurredAt, month.periodStart),
    lte(movements.occurredAt, month.periodEnd),
  );

  const rows = await db
    .select({
      categoryId: movements.categoryId,
      total: sql<number>`sum(${movements.amount})`,
    })
    .from(movements)
    .where(and(inPeriod, eq(movements.currency, currency)))
    .groupBy(movements.categoryId);

  const others = await db
    .select({
      currency: movements.currency,
      total: sql<number>`sum(${movements.amount})`,
    })
    .from(movements)
    .where(and(inPeriod, ne(movements.currency, currency)))
    .groupBy(movements.currency)
    .orderBy(asc(movements.currency));

  return {
    byCategory: new Map(rows.map((row) => [row.categoryId, row.total ?? 0])),
    otherCurrencies: others.map((row) => ({ currency: row.currency, total: row.total ?? 0 })),
  };
}

/**
 * Devuelve el presupuesto de un mes, o `null` si el usuario no tiene uno.
 *
 * Leer nunca escribe: un mes sin presupuesto se responde vacío y es la vista quien ofrece
 * crearlo. Un GET que crea filas no es idempotente, no se puede cachear, y generaría
 * presupuestos fantasma de meses que el usuario solo estaba curioseando.
 */
export async function getBudgetForMonth(
  userId: string,
  month: BudgetMonth,
): Promise<Budget | null> {
  const db = getDb();

  const budget = await db
    .select()
    .from(budgets)
    .where(and(eq(budgets.userId, userId), eq(budgets.periodStart, month.periodStart)))
    .get();

  if (!budget) return null;

  const limitRows = await db
    .select({
      id: budgetCategoryAmounts.id,
      categoryId: budgetCategoryAmounts.categoryId,
      categoryName: catalogCategories.name,
      amount: budgetCategoryAmounts.amount,
    })
    .from(budgetCategoryAmounts)
    .innerJoin(
      catalogCategories,
      eq(catalogCategories.id, budgetCategoryAmounts.categoryId),
    )
    .where(eq(budgetCategoryAmounts.budgetId, budget.id))
    .orderBy(asc(catalogCategories.name));

  const spending = await loadSpending(userId, month, budget.currency);

  const limits: BudgetLimit[] = limitRows.map((row) => ({
    id: row.id,
    categoryId: row.categoryId,
    categoryName: row.categoryName,
    amount: row.amount,
    spent: spending.byCategory.get(row.categoryId) ?? 0,
  }));

  return {
    id: budget.id,
    scope: budget.scope as BudgetScope,
    monthlyTotal: budget.monthlyTotal,
    currency: budget.currency,
    month: month.key,
    limits,
    spendingInOtherCurrencies: spending.otherCurrencies,
  };
}

/**
 * Comprueba que la categoría existe, pertenece al usuario y es de gasto.
 *
 * Vive aquí y no en la validación de dominio porque requiere consultar la base. No se
 * delega al cliente: presupuestar un ingreso no significa nada en este modelo, y confiar
 * en que el select del formulario filtre deja la regla sin cumplir para cualquier
 * llamada directa a la API.
 */
async function assertExpenseCategory(
  userId: string,
  categoryId: string,
): Promise<BudgetFailure | null> {
  const db = getDb();
  const category = await db
    .select({ kind: catalogCategories.kind })
    .from(catalogCategories)
    .where(and(eq(catalogCategories.id, categoryId), eq(catalogCategories.userId, userId)))
    .get();

  if (!category) {
    return {
      kind: "validation_error",
      message: "La categoria no es valida.",
      fields: [{ field: "categoryId", message: "La categoria no existe." }],
    };
  }
  if (category.kind !== "expense") {
    return {
      kind: "validation_error",
      message: "La categoria no es valida.",
      fields: [
        { field: "categoryId", message: "Solo puedes presupuestar categorias de gasto." },
      ],
    };
  }
  return null;
}

async function resolveOrCreateBudget(
  userId: string,
  month: BudgetMonth,
  currency: string,
): Promise<string> {
  const db = getDb();
  const existing = await db
    .select({ id: budgets.id })
    .from(budgets)
    .where(and(eq(budgets.userId, userId), eq(budgets.periodStart, month.periodStart)))
    .get();

  if (existing) return existing.id;

  const now = new Date();
  const id = randomUUID();
  await db.insert(budgets).values({
    id,
    userId,
    scope: "category",
    monthlyTotal: null,
    currency,
    periodStart: month.periodStart,
    periodEnd: month.periodEnd,
    createdAt: now,
    updatedAt: now,
  });
  return id;
}

/** Crea o actualiza el tope de una categoría, respetando el único `(budgetId, categoryId)`. */
export async function upsertBudgetLimit(
  userId: string,
  month: BudgetMonth,
  input: BudgetLimitInput,
  fallbackCurrency: string,
): Promise<BudgetServiceResult<Budget>> {
  const invalid = await assertExpenseCategory(userId, input.categoryId);
  if (invalid) return { ok: false, error: invalid };

  const db = getDb();
  const budgetId = await resolveOrCreateBudget(userId, month, fallbackCurrency);
  const now = new Date();

  await db
    .insert(budgetCategoryAmounts)
    .values({
      id: randomUUID(),
      budgetId,
      categoryId: input.categoryId,
      amount: input.amount,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [budgetCategoryAmounts.budgetId, budgetCategoryAmounts.categoryId],
      set: { amount: input.amount, updatedAt: now },
    });

  const budget = await getBudgetForMonth(userId, month);
  if (!budget) {
    return { ok: false, error: { kind: "not_found", message: "No encontramos el presupuesto." } };
  }
  return { ok: true, value: budget };
}

export async function removeBudgetLimit(
  userId: string,
  month: BudgetMonth,
  categoryId: string,
): Promise<BudgetServiceResult<Budget | null>> {
  const db = getDb();

  // El presupuesto se resuelve por usuario y mes, nunca por un id que venga del cliente.
  const budget = await db
    .select({ id: budgets.id })
    .from(budgets)
    .where(and(eq(budgets.userId, userId), eq(budgets.periodStart, month.periodStart)))
    .get();

  if (!budget) {
    return { ok: false, error: { kind: "not_found", message: "No encontramos el presupuesto." } };
  }

  await db
    .delete(budgetCategoryAmounts)
    .where(
      and(
        eq(budgetCategoryAmounts.budgetId, budget.id),
        eq(budgetCategoryAmounts.categoryId, categoryId),
      ),
    );

  return { ok: true, value: await getBudgetForMonth(userId, month) };
}

/** Los topes del mes anterior, para que la vista los ofrezca antes de copiar nada. */
export async function getPreviousMonthLimits(
  userId: string,
  month: BudgetMonth,
): Promise<{ month: string; currency: string; limits: BudgetLimit[] } | null> {
  const previous = previousBudgetMonth(month);
  const budget = await getBudgetForMonth(userId, previous);
  if (!budget || budget.limits.length === 0) return null;
  return { month: previous.key, currency: budget.currency, limits: budget.limits };
}

/**
 * Crea el presupuesto del mes con los topes que el usuario confirmó copiar.
 *
 * Recibe las categorías confirmadas en lugar de copiar el mes anterior entero: el usuario
 * puede descartar líneas antes de confirmar, y arrastrar categorías que ya no usa sería
 * exactamente el tipo de dato basura que nadie limpia después.
 */
export async function copyBudgetFromPreviousMonth(
  userId: string,
  month: BudgetMonth,
  categoryIds: string[],
): Promise<BudgetServiceResult<Budget>> {
  const previous = previousBudgetMonth(month);
  const source = await getBudgetForMonth(userId, previous);
  if (!source) {
    return {
      ok: false,
      error: { kind: "not_found", message: "No hay presupuesto del mes anterior para copiar." },
    };
  }

  const existing = await getBudgetForMonth(userId, month);
  if (existing) {
    return {
      ok: false,
      error: { kind: "conflict", message: "Este mes ya tiene un presupuesto." },
    };
  }

  const wanted = new Set(categoryIds);
  const selected = source.limits.filter((limit) => wanted.has(limit.categoryId));
  if (selected.length === 0) {
    return {
      ok: false,
      error: {
        kind: "validation_error",
        message: "Selecciona al menos un tope para copiar.",
        fields: [{ field: "categoryIds", message: "Selecciona al menos un tope." }],
      },
    };
  }

  const db = getDb();
  const now = new Date();
  const budgetId = randomUUID();

  await db.insert(budgets).values({
    id: budgetId,
    userId,
    scope: source.scope,
    monthlyTotal: source.monthlyTotal,
    currency: source.currency,
    periodStart: month.periodStart,
    periodEnd: month.periodEnd,
    createdAt: now,
    updatedAt: now,
  });

  await db.insert(budgetCategoryAmounts).values(
    selected.map((limit) => ({
      id: randomUUID(),
      budgetId,
      categoryId: limit.categoryId,
      amount: limit.amount,
      createdAt: now,
      updatedAt: now,
    })),
  );

  const created = await getBudgetForMonth(userId, month);
  if (!created) {
    return { ok: false, error: { kind: "not_found", message: "No encontramos el presupuesto." } };
  }
  return { ok: true, value: created };
}

/** Categorías de gasto del usuario que aún no tienen tope en el mes. */
export async function listBudgetableCategories(
  userId: string,
  month: BudgetMonth,
): Promise<{ id: string; name: string }[]> {
  const db = getDb();
  const budget = await getBudgetForMonth(userId, month);
  const taken = new Set((budget?.limits ?? []).map((limit) => limit.categoryId));

  const categories = await db
    .select({ id: catalogCategories.id, name: catalogCategories.name })
    .from(catalogCategories)
    .where(and(eq(catalogCategories.userId, userId), eq(catalogCategories.kind, "expense")))
    .orderBy(asc(catalogCategories.name));

  return categories.filter((category) => !taken.has(category.id));
}
