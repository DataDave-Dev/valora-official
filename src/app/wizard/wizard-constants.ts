export type AccountType = "debit" | "credit" | "savings" | "cash";

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  debit: "Debito",
  credit: "Credito",
  savings: "Ahorro",
  cash: "Efectivo",
};

export const ACCOUNT_TYPE_DESCRIPTIONS: Record<AccountType, string> = {
  debit: "Cuenta de uso cotidiano",
  credit: "Tarjeta de credito con limite",
  savings: "Cuenta dedicada a guardar dinero",
  cash: "Efectivo que cargas encima",
};

export const RISK_LABELS: Record<"low" | "medium" | "high", string> = {
  low: "Bajo",
  medium: "Medio",
  high: "Alto",
};

export type BudgetScope = "global" | "category" | "both";

export const BUDGET_SCOPE_LABELS: Record<BudgetScope, string> = {
  global: "Monto mensual global",
  category: "Monto por categoria",
  both: "Global y por categoria",
};
