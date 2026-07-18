import {
  isValidCurrencyCode,
  normalizeCurrencyCode,
} from "./currency";

export const ACCOUNT_TYPES = ["debit", "credit", "savings", "cash"] as const;
export type AccountType = (typeof ACCOUNT_TYPES)[number];

export const ACCOUNT_STATUSES = ["active", "inactive"] as const;
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];
export type AccountStatusFilter = AccountStatus | "all";

export type AccountFieldError = { field: string; message: string };

export type AccountInput = {
  type: AccountType;
  name: string;
  institution: string;
  currency: string;
  alias?: string | null;
  lastFourDigits?: string | null;
  notes?: string | null;
  currentBalance?: number | null;
  initialBalance?: number | null;
  statementBalance?: number | null;
  creditLimit?: number | null;
  statementClosingDay?: number | null;
  paymentDueDay?: number | null;
  minimumPayment?: number | null;
  paymentToAvoidInterest?: number | null;
  interestRate?: number | null;
  annualFee?: number | null;
};

export type AccountDraftInput = AccountInput & {
  id?: string;
};

export type AccountsDraft = {
  accounts: AccountDraftInput[];
};

export type AccountValidationResult =
  | { ok: true; value: AccountInput }
  | { ok: false; errors: AccountFieldError[] };

export type AccountsDraftValidationResult =
  | { ok: true; value: AccountsDraft }
  | { ok: false; errors: AccountFieldError[] };

export const ACCOUNT_NAME_MAX = 80;
export const ACCOUNT_INSTITUTION_MAX = 80;
export const ACCOUNT_ALIAS_MAX = 80;
export const ACCOUNT_NOTES_MAX = 500;

function asRecord(raw: unknown): Record<string, unknown> {
  return raw && typeof raw === "object" && !Array.isArray(raw)
    ? (raw as Record<string, unknown>)
    : {};
}

function optionalText(
  raw: unknown,
  field: string,
  label: string,
  max: number,
  errors: AccountFieldError[],
): string | null {
  if (raw === null || raw === undefined || raw === "") return null;
  if (typeof raw !== "string") {
    errors.push({ field, message: `${label} debe ser texto valido.` });
    return null;
  }
  const value = raw.trim();
  if (!value) return null;
  if (value.length > max) {
    errors.push({
      field,
      message: `${label} no puede superar ${max} caracteres.`,
    });
  }
  return value || null;
}

function requiredText(
  raw: unknown,
  field: string,
  label: string,
  max: number,
  errors: AccountFieldError[],
): string {
  if (typeof raw !== "string") {
    errors.push({ field, message: `${label} es obligatorio.` });
    return "";
  }
  const value = raw.trim();
  if (!value) {
    errors.push({ field, message: `${label} es obligatorio.` });
  } else if (value.length > max) {
    errors.push({
      field,
      message: `${label} no puede superar ${max} caracteres.`,
    });
  }
  return value;
}

function optionalNumber(
  raw: unknown,
  field: string,
  label: string,
  errors: AccountFieldError[],
): number | null {
  if (raw === null || raw === undefined || raw === "") return null;
  const value = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(value)) {
    errors.push({ field, message: `${label} debe ser un numero valido.` });
    return null;
  }
  return value;
}

function requiredPositiveNumber(
  raw: unknown,
  field: string,
  label: string,
  errors: AccountFieldError[],
): number | null {
  const value = optionalNumber(raw, field, label, errors);
  if (value === null) {
    errors.push({ field, message: `${label} es obligatorio.` });
    return null;
  }
  if (value <= 0) {
    errors.push({ field, message: `${label} debe ser mayor a cero.` });
  }
  return value;
}

function requiredDayOfMonth(
  raw: unknown,
  field: string,
  label: string,
  errors: AccountFieldError[],
): number | null {
  const value = optionalNumber(raw, field, label, errors);
  if (value === null) {
    errors.push({ field, message: `${label} es obligatorio.` });
    return null;
  }
  if (!Number.isInteger(value) || value < 1 || value > 31) {
    errors.push({
      field,
      message: `${label} debe ser un dia entero entre 1 y 31.`,
    });
  }
  return value;
}

function validateType(
  raw: unknown,
  field: string,
  errors: AccountFieldError[],
): AccountType {
  if (typeof raw === "string" && ACCOUNT_TYPES.includes(raw as AccountType)) {
    return raw as AccountType;
  }
  errors.push({ field, message: "Selecciona un tipo de cuenta valido." });
  return "debit";
}

function validateCurrency(
  raw: unknown,
  field: string,
  errors: AccountFieldError[],
): string {
  if (!isValidCurrencyCode(raw)) {
    errors.push({
      field,
      message: "La moneda debe ser un codigo ISO de 3 letras valido.",
    });
    return "";
  }
  return normalizeCurrencyCode(raw)!;
}

function validateLastFourDigits(
  raw: unknown,
  field: string,
  errors: AccountFieldError[],
): string | null {
  const value = optionalText(raw, field, "Los ultimos 4 digitos", 4, errors);
  if (!value) return null;
  if (!/^\d{4}$/.test(value)) {
    errors.push({
      field,
      message: "Los ultimos 4 digitos deben contener exactamente 4 numeros.",
    });
  }
  return value;
}

function normalizeAccountRecord(
  record: Record<string, unknown>,
  prefix: string,
  errors: AccountFieldError[],
): AccountDraftInput | null {
  const type = validateType(record.type, `${prefix}.type`, errors);
  const name = requiredText(
    record.name,
    `${prefix}.name`,
    "El nombre",
    ACCOUNT_NAME_MAX,
    errors,
  );
  const institution = requiredText(
    record.institution,
    `${prefix}.institution`,
    "La institucion",
    ACCOUNT_INSTITUTION_MAX,
    errors,
  );
  const currency = validateCurrency(record.currency, `${prefix}.currency`, errors);

  const isCredit = type === "credit";
  const creditLimit = isCredit
    ? requiredPositiveNumber(
        record.creditLimit,
        `${prefix}.creditLimit`,
        "El limite de credito",
        errors,
      )
    : null;
  const statementClosingDay = isCredit
    ? requiredDayOfMonth(
        record.statementClosingDay,
        `${prefix}.statementClosingDay`,
        "El dia de corte",
        errors,
      )
    : null;
  const paymentDueDay = isCredit
    ? requiredDayOfMonth(
        record.paymentDueDay,
        `${prefix}.paymentDueDay`,
        "El dia limite de pago",
        errors,
      )
    : null;

  const account: AccountDraftInput = {
    id: typeof record.id === "string" && record.id.trim() ? record.id : undefined,
    type,
    name,
    institution,
    currency,
    alias: optionalText(
      record.alias,
      `${prefix}.alias`,
      "El alias",
      ACCOUNT_ALIAS_MAX,
      errors,
    ),
    lastFourDigits: validateLastFourDigits(
      record.lastFourDigits,
      `${prefix}.lastFourDigits`,
      errors,
    ),
    notes: optionalText(
      record.notes,
      `${prefix}.notes`,
      "Las notas",
      ACCOUNT_NOTES_MAX,
      errors,
    ),
    currentBalance: optionalNumber(
      record.currentBalance,
      `${prefix}.currentBalance`,
      "El saldo actual",
      errors,
    ),
    initialBalance: optionalNumber(
      record.initialBalance,
      `${prefix}.initialBalance`,
      "El saldo inicial",
      errors,
    ),
    statementBalance: optionalNumber(
      record.statementBalance,
      `${prefix}.statementBalance`,
      "El saldo al corte",
      errors,
    ),
    creditLimit,
    statementClosingDay,
    paymentDueDay,
    minimumPayment: optionalNumber(
      record.minimumPayment,
      `${prefix}.minimumPayment`,
      "El pago minimo",
      errors,
    ),
    paymentToAvoidInterest: optionalNumber(
      record.paymentToAvoidInterest,
      `${prefix}.paymentToAvoidInterest`,
      "El pago para no generar intereses",
      errors,
    ),
    interestRate: optionalNumber(
      record.interestRate,
      `${prefix}.interestRate`,
      "La tasa de interes",
      errors,
    ),
    annualFee: optionalNumber(
      record.annualFee,
      `${prefix}.annualFee`,
      "La anualidad",
      errors,
    ),
  };

  if (!name || !institution || !currency) return null;
  return account;
}

export function validateAccountInput(raw: unknown): AccountValidationResult {
  const errors: AccountFieldError[] = [];
  const account = normalizeAccountRecord(asRecord(raw), "root", errors);
  if (!account || errors.length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      type: account.type,
      name: account.name,
      institution: account.institution,
      currency: account.currency,
      alias: account.alias,
      lastFourDigits: account.lastFourDigits,
      notes: account.notes,
      currentBalance: account.currentBalance,
      initialBalance: account.initialBalance,
      statementBalance: account.statementBalance,
      creditLimit: account.creditLimit,
      statementClosingDay: account.statementClosingDay,
      paymentDueDay: account.paymentDueDay,
      minimumPayment: account.minimumPayment,
      paymentToAvoidInterest: account.paymentToAvoidInterest,
      interestRate: account.interestRate,
      annualFee: account.annualFee,
    },
  };
}

export function validateAccountsDraft(
  raw: unknown,
): AccountsDraftValidationResult {
  const record = asRecord(raw);
  const source = Array.isArray(record.accounts) ? record.accounts : [];
  const errors: AccountFieldError[] = [];
  const accounts: AccountDraftInput[] = [];

  source.forEach((item, index) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      errors.push({
        field: `accounts[${index}]`,
        message: "Cuenta invalida.",
      });
      return;
    }
    const value = normalizeAccountRecord(
      item as Record<string, unknown>,
      `accounts[${index}]`,
      errors,
    );
    if (value) accounts.push(value);
  });

  return errors.length > 0
    ? { ok: false, errors }
    : { ok: true, value: { accounts } };
}

export function parseAccountStatusFilter(
  params: URLSearchParams,
): AccountStatusFilter {
  const raw = params.get("status");
  if (raw === "active" || raw === "inactive" || raw === "all") return raw;
  return "all";
}
