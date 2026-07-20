import {
  isValidCurrencyCode,
  normalizeCurrencyCode,
} from "./currency";
import {
  MOVEMENT_CANCELLATION_REASON_MAX,
  MOVEMENT_DESCRIPTION_MAX,
  MOVEMENT_LIST_DEFAULT_LIMIT,
  MOVEMENT_LIST_MAX_LIMIT,
  MOVEMENT_NOTES_MAX,
  MOVEMENT_STATUSES,
  MOVEMENT_TYPES,
  type MovementCancellationInput,
  type MovementCursor,
  type MovementFieldError,
  type MovementInput,
  type MovementListFilters,
  type MovementListStatus,
  type MovementStatus,
  type MovementType,
} from "./movement";

export type MovementValidationResult =
  | { ok: true; value: MovementInput }
  | { ok: false; errors: MovementFieldError[] };

export type MovementCancellationValidationResult =
  | { ok: true; value: MovementCancellationInput }
  | { ok: false; errors: MovementFieldError[] };

export type MovementListFiltersValidationResult =
  | { ok: true; value: MovementListFilters }
  | { ok: false; errors: MovementFieldError[] };

function formatDateOnly(value: Date): string {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function createDefaultMovementListSearchParams(
  now = new Date(),
): URLSearchParams {
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  const params = new URLSearchParams();
  params.set("from", formatDateOnly(start));
  params.set("to", formatDateOnly(end));
  params.set("status", "active");
  return params;
}

function asRecord(raw: unknown): Record<string, unknown> {
  return raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
}

function requiredText(
  raw: unknown,
  field: string,
  label: string,
  max: number,
  errors: MovementFieldError[],
): string {
  const value = typeof raw === "string" ? raw.trim() : "";
  if (value === "") {
    errors.push({ field, message: `${label} es obligatorio.` });
  } else if (value.length > max) {
    errors.push({ field, message: `${label} no puede superar ${max} caracteres.` });
  }
  return value;
}

function optionalText(
  raw: unknown,
  field: string,
  label: string,
  max: number,
  errors: MovementFieldError[],
): string | null {
  if (raw === null || raw === undefined || raw === "") return null;
  const value = typeof raw === "string" ? raw.trim() : "";
  if (value === "") {
    errors.push({ field, message: `${label} debe ser texto valido.` });
  } else if (value.length > max) {
    errors.push({ field, message: `${label} no puede superar ${max} caracteres.` });
  }
  return value || null;
}

function validateType(
  raw: unknown,
  errors: MovementFieldError[],
): MovementType {
  if (typeof raw === "string" && MOVEMENT_TYPES.includes(raw as MovementType)) {
    return raw as MovementType;
  }
  errors.push({ field: "type", message: "Selecciona un tipo de movimiento valido." });
  return "expense";
}

function validateAmount(raw: unknown, errors: MovementFieldError[]): number {
  const value = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(value) || value <= 0) {
    errors.push({ field: "amount", message: "El monto debe ser mayor a cero." });
  }
  return value;
}

function validateCurrency(raw: unknown, errors: MovementFieldError[]): string {
  const value = isValidCurrencyCode(raw) ? normalizeCurrencyCode(raw) : null;
  if (!value) {
    errors.push({
      field: "currency",
      message: "La moneda debe ser un codigo ISO de 3 letras valido.",
    });
    return "";
  }
  return value;
}

function startOfUtcDay(value: Date): number {
  return Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate());
}

function validateOccurredAt(raw: unknown, errors: MovementFieldError[]): string {
  if (typeof raw !== "string" || Number.isNaN(Date.parse(raw))) {
    errors.push({ field: "occurredAt", message: "Selecciona una fecha valida." });
    return "";
  }
  const date = new Date(raw);
  // Se compara por dia UTC, no por instante: el cliente ancla la fecha elegida a las 12:00
  // locales, asi que registrar un movimiento de hoy por la manana caeria "en el futuro"
  // si se comparara contra el reloj. Un movimiento pasado siempre se acepta.
  if (startOfUtcDay(date) > startOfUtcDay(new Date())) {
    errors.push({ field: "occurredAt", message: "La fecha no puede ser futura." });
    return "";
  }
  return date.toISOString();
}

/** Validates and normalizes untrusted movement input at the API boundary. */
export function validateMovementInput(raw: unknown): MovementValidationResult {
  const rec = asRecord(raw);
  const errors: MovementFieldError[] = [];

  const value: MovementInput = {
    type: validateType(rec.type, errors),
    amount: validateAmount(rec.amount, errors),
    currency: validateCurrency(rec.currency, errors),
    occurredAt: validateOccurredAt(rec.occurredAt, errors),
    accountId: requiredText(rec.accountId, "accountId", "La cuenta", 128, errors),
    categoryId: requiredText(rec.categoryId, "categoryId", "La categoria", 128, errors),
    subcategoryId: optionalText(
      rec.subcategoryId,
      "subcategoryId",
      "La subcategoria",
      128,
      errors,
    ),
    description: requiredText(
      rec.description,
      "description",
      "La descripcion",
      MOVEMENT_DESCRIPTION_MAX,
      errors,
    ),
    notes: optionalText(rec.notes, "notes", "Las notas", MOVEMENT_NOTES_MAX, errors),
  };

  return errors.length > 0 ? { ok: false, errors } : { ok: true, value };
}

export function validateMovementCancellationInput(
  raw: unknown,
): MovementCancellationValidationResult {
  const rec = asRecord(raw);
  const errors: MovementFieldError[] = [];
  const reason = requiredText(
    rec.reason,
    "reason",
    "El motivo de cancelacion",
    MOVEMENT_CANCELLATION_REASON_MAX,
    errors,
  );
  return errors.length > 0 ? { ok: false, errors } : { ok: true, value: { reason } };
}

function parseDateParam(
  raw: string | null,
  field: "from" | "to",
  errors: MovementFieldError[],
): Date | null {
  if (!raw) return null;
  const value = /^\d{4}-\d{2}-\d{2}$/.test(raw)
    ? `${raw}T${field === "to" ? "23:59:59.999" : "00:00:00.000"}Z`
    : raw;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    errors.push({ field, message: "La fecha no es valida." });
    return null;
  }
  return date;
}

function parseOptionalId(
  raw: string | null,
  field: "accountId" | "categoryId",
  errors: MovementFieldError[],
): string | null {
  if (raw === null) return null;
  const value = raw.trim();
  if (!value || value.length > 128) {
    errors.push({ field, message: "El identificador no es valido." });
    return null;
  }
  return value;
}

function parseCursor(
  raw: string | null,
  errors: MovementFieldError[],
): MovementCursor | null {
  if (!raw) return null;
  const separator = raw.indexOf(":");
  const occurredAt = Number(raw.slice(0, separator));
  const id = raw.slice(separator + 1);
  const date = new Date(occurredAt);
  if (
    separator < 1 ||
    !Number.isFinite(occurredAt) ||
    Number.isNaN(date.getTime()) ||
    !id ||
    id.length > 128
  ) {
    errors.push({ field: "cursor", message: "El cursor no es valido." });
    return null;
  }
  return { occurredAt: date, id };
}

function parseLimit(raw: string | null, errors: MovementFieldError[]): number {
  if (raw === null) return MOVEMENT_LIST_DEFAULT_LIMIT;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 1 || value > MOVEMENT_LIST_MAX_LIMIT) {
    errors.push({
      field: "limit",
      message: `El limite debe estar entre 1 y ${MOVEMENT_LIST_MAX_LIMIT}.`,
    });
    return MOVEMENT_LIST_DEFAULT_LIMIT;
  }
  return value;
}

function parseEnum<T extends readonly string[]>(
  raw: string | null,
  values: T,
  field: string,
  errors: MovementFieldError[],
): T[number] | null {
  if (raw === null) return null;
  if ((values as readonly string[]).includes(raw)) return raw as T[number];
  errors.push({ field, message: "El filtro no es valido." });
  return null;
}

export function parseMovementListFilters(
  params: URLSearchParams,
): MovementListFiltersValidationResult {
  const errors: MovementFieldError[] = [];
  const defaults = createDefaultMovementListSearchParams();
  const from = parseDateParam(params.get("from") ?? defaults.get("from"), "from", errors);
  const to = parseDateParam(params.get("to") ?? defaults.get("to"), "to", errors);
  if (from && to && from > to) {
    errors.push({ field: "to", message: "La fecha final debe ser posterior a la inicial." });
  }

  const rawStatus = params.get("status") ?? defaults.get("status");
  const status =
    rawStatus === "all"
      ? "all"
      : (parseEnum(rawStatus, MOVEMENT_STATUSES, "status", errors) as MovementStatus | null) ??
        "active";
  const q = params.get("q")?.trim() || null;
  if (q && q.length > 100) {
    errors.push({ field: "q", message: "La busqueda no puede superar 100 caracteres." });
  }

  const value: MovementListFilters = {
    from,
    to,
    type: parseEnum(params.get("type"), MOVEMENT_TYPES, "type", errors) as MovementType | null,
    accountId: parseOptionalId(params.get("accountId"), "accountId", errors),
    categoryId: parseOptionalId(params.get("categoryId"), "categoryId", errors),
    status: status as MovementListStatus,
    q,
    limit: parseLimit(params.get("limit"), errors),
    cursor: parseCursor(params.get("cursor"), errors),
  };

  return errors.length > 0 ? { ok: false, errors } : { ok: true, value };
}
