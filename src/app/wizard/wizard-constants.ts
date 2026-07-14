export type CountryOption = {
  code: string;
  name: string;
  currency: string;
  currencyName: string;
};

export const COUNTRY_OPTIONS: ReadonlyArray<CountryOption> = [
  { code: "MX", name: "Mexico", currency: "MXN", currencyName: "Peso mexicano" },
  { code: "US", name: "Estados Unidos", currency: "USD", currencyName: "Dolar estadounidense" },
  { code: "AR", name: "Argentina", currency: "ARS", currencyName: "Peso argentino" },
  { code: "CO", name: "Colombia", currency: "COP", currencyName: "Peso colombiano" },
  { code: "CL", name: "Chile", currency: "CLP", currencyName: "Peso chileno" },
  { code: "PE", name: "Peru", currency: "PEN", currencyName: "Sol peruano" },
  { code: "ES", name: "Espana", currency: "EUR", currencyName: "Euro" },
  { code: "BR", name: "Brasil", currency: "BRL", currencyName: "Real brasileno" },
  { code: "UY", name: "Uruguay", currency: "UYU", currencyName: "Peso uruguayo" },
];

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
