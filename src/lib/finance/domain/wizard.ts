export const WIZARD_STEPS = [
  "country_currency",
  "catalog",
  "bank_accounts",
  "loans",
  "investments",
  "budget_goals",
  "summary",
] as const;

export type WizardStep = (typeof WIZARD_STEPS)[number];

export const WIZARD_STEP_LABELS: Record<WizardStep, string> = {
  country_currency: "Pais y moneda",
  catalog: "Catalogo de categorias",
  bank_accounts: "Cuentas bancarias",
  loans: "Prestamos",
  investments: "Inversiones",
  budget_goals: "Presupuesto y metas",
  summary: "Resumen",
};

export const WIZARD_STEP_ORDER: Record<WizardStep, number> = {
  country_currency: 0,
  catalog: 1,
  bank_accounts: 2,
  loans: 3,
  investments: 4,
  budget_goals: 5,
  summary: 6,
};

const WIZARD_STEP_SET = new Set<string>(WIZARD_STEPS);

export function isWizardStep(value: unknown): value is WizardStep {
  return typeof value === "string" && WIZARD_STEP_SET.has(value);
}

export function nextStep(step: WizardStep): WizardStep | null {
  const order = WIZARD_STEP_ORDER[step];
  return WIZARD_STEPS[order + 1] ?? null;
}

export function previousStep(step: WizardStep): WizardStep | null {
  const order = WIZARD_STEP_ORDER[step];
  if (order <= 0) return null;
  return WIZARD_STEPS[order - 1] ?? null;
}

const ISO_COUNTRY = /^[A-Za-z]{2}$/;
const ISO_CURRENCY = /^[A-Za-z]{3}$/;

export type CountryCurrencyDraft = {
  country: string;
  currency: string;
};

export type CatalogDraft = {
  customizations: Array<{
    categoryId: string;
    action: "create" | "update" | "delete";
    name?: string;
    kind?: "income" | "expense";
  }>;
  subcategoryChanges: Array<{
    id: string;
    categoryId: string;
    action: "create" | "update" | "delete";
    name?: string;
  }>;
};

export type BankAccountDraft = {
  id?: string;
  type: "debit" | "credit" | "savings" | "cash";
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

export type BankAccountsDraft = {
  accounts: BankAccountDraft[];
};

export type LoanDraft = {
  id?: string;
  name: string;
  lender: string;
  currency: string;
  outstandingBalance: number;
  loanType?: string | null;
  notes?: string | null;
  originalAmount?: number | null;
  interestRate?: number | null;
  monthlyPayment?: number | null;
  startDate?: string | null;
  dueDate?: string | null;
};

export type LoansDraft = {
  loans: LoanDraft[];
};

export type InvestmentDraft = {
  id?: string;
  name: string;
  investmentType: string;
  institution: string;
  currency: string;
  currentValue: number;
  risk?: "low" | "medium" | "high" | null;
  notes?: string | null;
  initialAmount?: number | null;
  startDate?: string | null;
  expectedReturn?: number | null;
};

export type InvestmentsDraft = {
  investments: InvestmentDraft[];
};

export type BudgetDraft = {
  scope: "global" | "category" | "both";
  monthlyTotal?: number | null;
  currency: string;
  categoryAmounts: Array<{
    categoryId: string;
    amount: number;
  }>;
};

export type SavingsGoalDraft = {
  id?: string;
  name: string;
  targetAmount: number;
  currency: string;
  notes?: string | null;
  initialContribution?: number | null;
  targetDate?: string | null;
  linkedAccountId?: string | null;
};

export type BudgetGoalsDraft = {
  budget?: BudgetDraft | null;
  goals: SavingsGoalDraft[];
};

export type WizardDraft = {
  countryCurrency?: CountryCurrencyDraft;
  catalog?: CatalogDraft;
  bankAccounts?: BankAccountsDraft;
  loans?: LoansDraft;
  investments?: InvestmentsDraft;
  budgetGoals?: BudgetGoalsDraft;
};

export const emptyWizardDraft: WizardDraft = {};

export type WizardFieldError = { field: string; message: string };

export type WizardValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; errors: WizardFieldError[] };

function fail(field: string, message: string): WizardFieldError {
  return { field, message };
}

function asString(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function asNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

function asArray(value: unknown): unknown[] | null {
  return Array.isArray(value) ? value : null;
}

type FieldError = WizardFieldError;
type FieldOutcome = { ok: true; value: string } | { ok: false; error: FieldError };

function validateCountryField(value: string | null, field: string): FieldOutcome {
  if (value === null) return { ok: false, error: fail(field, "Pais requerido") };
  if (!ISO_COUNTRY.test(value)) return { ok: false, error: fail(field, "Codigo de pais invalido (2 letras)") };
  return { ok: true, value: value.toUpperCase() };
}

function validateCurrencyField(value: string | null, field: string): FieldOutcome {
  if (value === null) return { ok: false, error: fail(field, "Moneda requerida") };
  if (!ISO_CURRENCY.test(value)) return { ok: false, error: fail(field, "Codigo de moneda invalido (3 letras)") };
  return { ok: true, value: value.toUpperCase() };
}

export function validateCountryCurrency(
  input: unknown,
): WizardValidationResult<CountryCurrencyDraft> {
  const rec = asRecord(input);
  if (!rec) return { ok: false, errors: [fail("root", "Datos invalidos")] };
  const country = validateCountryField(asString(rec.country), "country");
  const currency = validateCurrencyField(asString(rec.currency), "currency");
  const errors: FieldError[] = [];
  if (!country.ok) errors.push(country.error);
  if (!currency.ok) errors.push(currency.error);
  if (errors.length > 0) return { ok: false, errors };
  if (!country.ok || !currency.ok) return { ok: false, errors: [] };
  return {
    ok: true,
    value: { country: country.value, currency: currency.value },
  };
}

export function validateBankAccounts(
  input: unknown,
): WizardValidationResult<BankAccountsDraft> {
  const rec = asRecord(input);
  if (!rec) return { ok: false, errors: [fail("root", "Datos invalidos")] };
  const raw = asArray(rec.accounts) ?? [];
  const errors: FieldError[] = [];
  const accounts: BankAccountDraft[] = [];
  raw.forEach((item, i) => {
    const r = asRecord(item);
    if (!r) {
      errors.push(fail(`accounts[${i}]`, "Cuenta invalida"));
      return;
    }
    const typeRaw = asString(r.type);
    if (typeRaw !== "debit" && typeRaw !== "credit" && typeRaw !== "savings" && typeRaw !== "cash") {
      errors.push(fail(`accounts[${i}].type`, "Tipo de cuenta invalido"));
      return;
    }
    const name = asString(r.name);
    if (!name) errors.push(fail(`accounts[${i}].name`, "Nombre requerido"));
    const institution = asString(r.institution);
    if (!institution) errors.push(fail(`accounts[${i}].institution`, "Institucion requerida"));
    const currency = validateCurrencyField(asString(r.currency), `accounts[${i}].currency`);
    if (!currency.ok) errors.push(currency.error);
    if (!name || !institution || !currency.ok) return;
    accounts.push({
      id: asString(r.id) ?? undefined,
      type: typeRaw,
      name,
      institution,
      currency: currency.value,
      alias: asString(r.alias),
      lastFourDigits: asString(r.lastFourDigits),
      notes: asString(r.notes),
      currentBalance: asNumber(r.currentBalance),
      initialBalance: asNumber(r.initialBalance),
      statementBalance: asNumber(r.statementBalance),
      creditLimit: asNumber(r.creditLimit),
      statementClosingDay: asNumber(r.statementClosingDay),
      paymentDueDay: asNumber(r.paymentDueDay),
      minimumPayment: asNumber(r.minimumPayment),
      paymentToAvoidInterest: asNumber(r.paymentToAvoidInterest),
      interestRate: asNumber(r.interestRate),
      annualFee: asNumber(r.annualFee),
    });
  });
  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, value: { accounts } };
}

export function validateLoans(input: unknown): WizardValidationResult<LoansDraft> {
  const rec = asRecord(input);
  if (!rec) return { ok: false, errors: [fail("root", "Datos invalidos")] };
  const raw = asArray(rec.loans) ?? [];
  const errors: FieldError[] = [];
  const loans: LoanDraft[] = [];
  raw.forEach((item, i) => {
    const r = asRecord(item);
    if (!r) {
      errors.push(fail(`loans[${i}]`, "Prestamo invalido"));
      return;
    }
    const name = asString(r.name);
    if (!name) errors.push(fail(`loans[${i}].name`, "Nombre requerido"));
    const lender = asString(r.lender);
    if (!lender) errors.push(fail(`loans[${i}].lender`, "Acreedor requerido"));
    const currency = validateCurrencyField(asString(r.currency), `loans[${i}].currency`);
    if (!currency.ok) errors.push(currency.error);
    const outstandingRaw = asNumber(r.outstandingBalance);
    if (outstandingRaw === null) {
      errors.push(fail(`loans[${i}].outstandingBalance`, "Saldo pendiente requerido"));
      return;
    }
    if (!name || !lender || !currency.ok) return;
    loans.push({
      id: asString(r.id) ?? undefined,
      name,
      lender,
      currency: currency.value,
      outstandingBalance: outstandingRaw,
      loanType: asString(r.loanType),
      notes: asString(r.notes),
      originalAmount: asNumber(r.originalAmount),
      interestRate: asNumber(r.interestRate),
      monthlyPayment: asNumber(r.monthlyPayment),
      startDate: asString(r.startDate),
      dueDate: asString(r.dueDate),
    });
  });
  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, value: { loans } };
}

export function validateInvestments(
  input: unknown,
): WizardValidationResult<InvestmentsDraft> {
  const rec = asRecord(input);
  if (!rec) return { ok: false, errors: [fail("root", "Datos invalidos")] };
  const raw = asArray(rec.investments) ?? [];
  const errors: FieldError[] = [];
  const investments: InvestmentDraft[] = [];
  raw.forEach((item, i) => {
    const r = asRecord(item);
    if (!r) {
      errors.push(fail(`investments[${i}]`, "Inversion invalida"));
      return;
    }
    const name = asString(r.name);
    if (!name) errors.push(fail(`investments[${i}].name`, "Nombre requerido"));
    const investmentType = asString(r.investmentType);
    if (!investmentType) errors.push(fail(`investments[${i}].investmentType`, "Tipo requerido"));
    const institution = asString(r.institution);
    if (!institution) errors.push(fail(`investments[${i}].institution`, "Institucion requerida"));
    const currency = validateCurrencyField(asString(r.currency), `investments[${i}].currency`);
    if (!currency.ok) errors.push(currency.error);
    const currentValue = asNumber(r.currentValue);
    if (currentValue === null) {
      errors.push(fail(`investments[${i}].currentValue`, "Valor actual requerido"));
      return;
    }
    if (!name || !investmentType || !institution || !currency.ok) return;
    const riskRaw = asString(r.risk);
    const risk: "low" | "medium" | "high" | null =
      riskRaw === "low" || riskRaw === "medium" || riskRaw === "high" ? riskRaw : null;
    investments.push({
      id: asString(r.id) ?? undefined,
      name,
      investmentType,
      institution,
      currency: currency.value,
      currentValue,
      risk,
      notes: asString(r.notes),
      initialAmount: asNumber(r.initialAmount),
      startDate: asString(r.startDate),
      expectedReturn: asNumber(r.expectedReturn),
    });
  });
  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, value: { investments } };
}

const BUDGET_SCOPES = new Set(["global", "category", "both"]);

export function validateBudgetGoals(
  input: unknown,
): WizardValidationResult<BudgetGoalsDraft> {
  const rec = asRecord(input);
  if (!rec) return { ok: false, errors: [fail("root", "Datos invalidos")] };
  const errors: FieldError[] = [];
  let budget: BudgetDraft | null = null;

  if (rec.budget !== null && rec.budget !== undefined) {
    const b = asRecord(rec.budget);
    if (!b) {
      errors.push(fail("budget", "Presupuesto invalido"));
    } else {
      const scopeRaw = asString(b.scope);
      const scope = scopeRaw && BUDGET_SCOPES.has(scopeRaw) ? (scopeRaw as BudgetDraft["scope"]) : null;
      if (!scope) {
        errors.push(fail("budget.scope", "Tipo de presupuesto invalido"));
      }
      const currency = validateCurrencyField(asString(b.currency), "budget.currency");
      if (!currency.ok) errors.push(currency.error);
      if (scope && currency.ok) {
        const amountsRaw = asArray(b.categoryAmounts) ?? [];
        const amounts: { categoryId: string; amount: number }[] = [];
        amountsRaw.forEach((item, i) => {
          const a = asRecord(item);
          if (!a) {
            errors.push(fail(`budget.categoryAmounts[${i}]`, "Monto invalido"));
            return;
          }
          const categoryId = asString(a.categoryId);
          if (!categoryId) errors.push(fail(`budget.categoryAmounts[${i}].categoryId`, "Categoria requerida"));
          const amount = asNumber(a.amount);
          if (amount === null) errors.push(fail(`budget.categoryAmounts[${i}].amount`, "Monto requerido"));
          if (categoryId && amount !== null) {
            amounts.push({ categoryId, amount });
          }
        });
        budget = {
          scope,
          currency: currency.value,
          monthlyTotal: asNumber(b.monthlyTotal),
          categoryAmounts: amounts,
        };
      }
    }
  }

  const goalsRaw = asArray(rec.goals) ?? [];
  const goals: SavingsGoalDraft[] = [];
  goalsRaw.forEach((item, i) => {
    const g = asRecord(item);
    if (!g) {
      errors.push(fail(`goals[${i}]`, "Meta invalida"));
      return;
    }
    const name = asString(g.name);
    if (!name) errors.push(fail(`goals[${i}].name`, "Nombre requerido"));
    const targetAmount = asNumber(g.targetAmount);
    if (targetAmount === null) {
      errors.push(fail(`goals[${i}].targetAmount`, "Objetivo requerido"));
      return;
    }
    const currency = validateCurrencyField(asString(g.currency), `goals[${i}].currency`);
    if (!currency.ok) errors.push(currency.error);
    if (!name || !currency.ok) return;
    goals.push({
      id: asString(g.id) ?? undefined,
      name,
      targetAmount,
      currency: currency.value,
      notes: asString(g.notes),
      initialContribution: asNumber(g.initialContribution),
      targetDate: asString(g.targetDate),
      linkedAccountId: asString(g.linkedAccountId),
    });
  });

  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, value: { budget, goals } };
}

export function validateCatalog(
  input: unknown,
): WizardValidationResult<CatalogDraft> {
  const rec = asRecord(input);
  if (!rec) return { ok: false, errors: [fail("root", "Datos invalidos")] };
  const errors: FieldError[] = [];
  const customizationsRaw = Array.isArray(rec.customizations) ? rec.customizations : [];
  const customizations: CatalogDraft["customizations"] = [];
  customizationsRaw.forEach((item, i) => {
    const r = asRecord(item);
    if (!r) {
      errors.push(fail(`customizations[${i}]`, "Cambio invalido"));
      return;
    }
    const categoryId = asString(r.categoryId);
    if (!categoryId) errors.push(fail(`customizations[${i}].categoryId`, "Categoria requerida"));
    const actionRaw = asString(r.action);
    const action =
      actionRaw === "create" || actionRaw === "update" || actionRaw === "delete"
        ? actionRaw
        : null;
    if (!action) {
      errors.push(fail(`customizations[${i}].action`, "Accion invalida"));
      return;
    }
    const kindRaw = asString(r.kind);
    const kind: "income" | "expense" | undefined =
      kindRaw === "income" || kindRaw === "expense" ? kindRaw : undefined;
    if (!categoryId) return;
    if (action === "create" || action === "update") {
      const name = asString(r.name);
      if (!name) errors.push(fail(`customizations[${i}].name`, "Nombre requerido"));
      if (name) customizations.push({ categoryId, action, name, kind });
    } else {
      customizations.push({ categoryId, action, kind });
    }
  });

  const subChangesRaw = Array.isArray(rec.subcategoryChanges) ? rec.subcategoryChanges : [];
  const subcategoryChanges: CatalogDraft["subcategoryChanges"] = [];
  subChangesRaw.forEach((item, i) => {
    const r = asRecord(item);
    if (!r) {
      errors.push(fail(`subcategoryChanges[${i}]`, "Cambio invalido"));
      return;
    }
    const id = asString(r.id);
    const categoryId = asString(r.categoryId);
    if (!categoryId) errors.push(fail(`subcategoryChanges[${i}].categoryId`, "Categoria requerida"));
    const actionRaw = asString(r.action);
    const action =
      actionRaw === "create" || actionRaw === "update" || actionRaw === "delete"
        ? actionRaw
        : null;
    if (!action) {
      errors.push(fail(`subcategoryChanges[${i}].action`, "Accion invalida"));
      return;
    }
    if (!id) errors.push(fail(`subcategoryChanges[${i}].id`, "Identificador requerido"));
    if (!categoryId || !id) return;
    if (action === "create" || action === "update") {
      const name = asString(r.name);
      if (!name) errors.push(fail(`subcategoryChanges[${i}].name`, "Nombre requerido"));
      if (name) subcategoryChanges.push({ id, categoryId, action, name });
    } else {
      subcategoryChanges.push({ id, categoryId, action });
    }
  });

  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, value: { customizations, subcategoryChanges } };
}

export type WizardState = {
  currentStep: WizardStep;
  completedSteps: WizardStep[];
  reentryFlag: boolean;
  draft: WizardDraft;
  finishedAt: Date | null;
  skippedAt: Date | null;
};

export function isWizardClosed(state: WizardState): boolean {
  return state.reentryFlag === false;
}

export function parseDraft(raw: string | null | undefined): WizardDraft {
  if (!raw) return emptyWizardDraft;
  try {
    const parsed = JSON.parse(raw) as unknown;
    return normalizeDraft(parsed);
  } catch {
    return emptyWizardDraft;
  }
}

function normalizeDraft(value: unknown): WizardDraft {
  if (!value || typeof value !== "object") return emptyWizardDraft;
  const v = value as Record<string, unknown>;
  const draft: WizardDraft = {};
  if (v.countryCurrency) {
    const r = validateCountryCurrency(v.countryCurrency);
    if (r.ok) draft.countryCurrency = r.value;
  }
  if (v.catalog) {
    const r = validateCatalog(v.catalog);
    if (r.ok) draft.catalog = r.value;
  }
  if (v.bankAccounts) {
    const r = validateBankAccounts(v.bankAccounts);
    if (r.ok) draft.bankAccounts = r.value;
  }
  if (v.loans) {
    const r = validateLoans(v.loans);
    if (r.ok) draft.loans = r.value;
  }
  if (v.investments) {
    const r = validateInvestments(v.investments);
    if (r.ok) draft.investments = r.value;
  }
  if (v.budgetGoals) {
    const r = validateBudgetGoals(v.budgetGoals);
    if (r.ok) draft.budgetGoals = r.value;
  }
  return draft;
}

function parseCompletedSteps(raw: string | null | undefined): WizardStep[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isWizardStep);
  } catch {
    return [];
  }
}

export function buildWizardState(row: {
  currentStep: string;
  completedSteps: string | null;
  reentryFlag: boolean;
  draftData: string | null;
  finishedAt: Date | null;
  skippedAt: Date | null;
}): WizardState {
  const currentStep = isWizardStep(row.currentStep) ? row.currentStep : "country_currency";
  return {
    currentStep,
    completedSteps: parseCompletedSteps(row.completedSteps),
    reentryFlag: row.reentryFlag,
    draft: parseDraft(row.draftData),
    finishedAt: row.finishedAt,
    skippedAt: row.skippedAt,
  };
}

export function serializeCompletedSteps(steps: ReadonlyArray<WizardStep>): string {
  const unique = Array.from(new Set(steps));
  return JSON.stringify(unique);
}

export function serializeDraft(draft: WizardDraft): string {
  return JSON.stringify(draft);
}
