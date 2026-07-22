/** Shared contract for budget forms, services and route handlers. */

export const BUDGET_SCOPES = ["global", "category", "both"] as const;
export type BudgetScope = (typeof BUDGET_SCOPES)[number];

export type BudgetFieldError = { field: string; message: string };

/** Un mes concreto, identificado como `YYYY-MM`. */
export type BudgetMonth = {
  key: string;
  periodStart: Date;
  periodEnd: Date;
};

export type BudgetLimitInput = {
  categoryId: string;
  amount: number;
};

/** Un tope con su consumo ya resuelto. */
export type BudgetLimit = {
  id: string;
  categoryId: string;
  categoryName: string;
  amount: number;
  spent: number;
};

export type Budget = {
  id: string;
  scope: BudgetScope;
  monthlyTotal: number | null;
  currency: string;
  month: string;
  limits: BudgetLimit[];
  /**
   * Gasto del periodo en monedas distintas a la del presupuesto. No se suma al consumo
   * porque no se convierte; se expone para que la vista lo advierta en lugar de
   * presentar un total silenciosamente incompleto.
   */
  spendingInOtherCurrencies: { currency: string; total: number }[];
};

export type BudgetLimitValidationResult =
  | { ok: true; value: BudgetLimitInput }
  | { ok: false; errors: BudgetFieldError[] };

export type BudgetMonthValidationResult =
  | { ok: true; value: BudgetMonth }
  | { ok: false; errors: BudgetFieldError[] };

const MONTH_PATTERN = /^(\d{4})-(0[1-9]|1[0-2])$/;

/**
 * Resuelve el rango de un mes anclado a UTC.
 *
 * Se ancla en UTC y no en la zona local del servidor por el mismo motivo que la
 * validación de fecha de los movimientos: el servidor no conoce la zona del usuario,
 * y anclar por mes evita que el presupuesto de un mes se resuelva distinto según la
 * hora en que se consulte.
 */
export function budgetMonthFromKey(key: string): BudgetMonth | null {
  const match = MONTH_PATTERN.exec(key);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  return {
    key,
    periodStart: new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0)),
    // Último instante del mes: el primer instante del siguiente, menos un milisegundo.
    periodEnd: new Date(Date.UTC(year, month, 1, 0, 0, 0, 0) - 1),
  };
}

export function budgetMonthKey(value: Date): string {
  return `${value.getUTCFullYear()}-${String(value.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function currentBudgetMonth(now: Date = new Date()): BudgetMonth {
  const month = budgetMonthFromKey(budgetMonthKey(now));
  // budgetMonthKey siempre produce una clave válida, así que esto no puede ser null.
  if (!month) throw new Error("No se pudo resolver el mes en curso.");
  return month;
}

/** El mes anterior al dado, para copiar sus topes. */
export function previousBudgetMonth(month: BudgetMonth): BudgetMonth {
  const previous = new Date(
    Date.UTC(month.periodStart.getUTCFullYear(), month.periodStart.getUTCMonth() - 1, 1),
  );
  return currentBudgetMonth(previous);
}

/**
 * Parsea el parámetro `periodo` de la URL. Ausente equivale al mes en curso;
 * un formato inválido se rechaza en lugar de degradar en silencio al mes actual,
 * porque una URL compartida con un mes mal escrito debe decirlo.
 */
export function parseBudgetMonthParam(
  raw: string | null | undefined,
  now: Date = new Date(),
): BudgetMonthValidationResult {
  if (raw === null || raw === undefined || raw === "") {
    return { ok: true, value: currentBudgetMonth(now) };
  }
  const month = budgetMonthFromKey(raw.trim());
  if (!month) {
    return {
      ok: false,
      errors: [{ field: "periodo", message: "El periodo debe tener el formato AAAA-MM." }],
    };
  }
  return { ok: true, value: month };
}

function asRecord(raw: unknown): Record<string, unknown> {
  return raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
}

/**
 * Valida un tope en el borde de la API. La comprobación de que la categoría existe,
 * pertenece al usuario y es de gasto vive en el servicio, que es quien puede consultarla:
 * aquí solo se validan forma y rango.
 */
export function validateBudgetLimitInput(raw: unknown): BudgetLimitValidationResult {
  const rec = asRecord(raw);
  const errors: BudgetFieldError[] = [];

  const categoryId = typeof rec.categoryId === "string" ? rec.categoryId.trim() : "";
  if (!categoryId) {
    errors.push({ field: "categoryId", message: "La categoria es obligatoria." });
  } else if (categoryId.length > 128) {
    errors.push({ field: "categoryId", message: "La categoria no es valida." });
  }

  const amount = typeof rec.amount === "number" ? rec.amount : Number(rec.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    errors.push({ field: "amount", message: "El monto debe ser mayor a cero." });
  }

  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, value: { categoryId, amount } };
}
