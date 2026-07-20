import type { AccountType } from "@/app/wizard/wizard-constants";

/** Lo mínimo que el filtrado necesita saber de una cuenta. */
export type FilterableAccount = {
  type: AccountType;
  status: "active" | "inactive";
  name: string;
  institution: string;
  currency: string;
  alias: string | null;
  lastFourDigits: string | null;
};

export type AccountStatusFilter = "active" | "inactive" | "all";

export type AccountFilters = {
  q: string;
  type: string;
  currency: string;
  status: AccountStatusFilter;
};

export const DEFAULT_ACCOUNT_FILTERS: AccountFilters = {
  q: "",
  type: "",
  currency: "",
  status: "active",
};

const STATUS_VALUES: AccountStatusFilter[] = ["active", "inactive", "all"];

/** Minúsculas y sin acentos, para que "nomina" encuentre "Nómina". */
export function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

/**
 * Filtra en cliente sobre el conjunto completo de cuentas del usuario.
 *
 * ponytail: `/cuentas` no pagina — `listAccounts(userId, "all")` entrega todas las cuentas,
 * así que filtrar aquí es correcto y evita un endpoint de listado. Si algún día se pagina,
 * esto debe moverse a servidor como en `/movimientos`.
 */
export function filterAccounts<T extends FilterableAccount>(
  accounts: T[],
  filters: AccountFilters,
): T[] {
  const term = normalizeText(filters.q);

  return accounts.filter((account) => {
    if (filters.status !== "all" && account.status !== filters.status) return false;
    if (filters.type && account.type !== filters.type) return false;
    if (filters.currency && account.currency !== filters.currency) return false;
    if (!term) return true;

    // Las notas quedan fuera a propósito: son texto libre y largo, y producen
    // coincidencias que el usuario no puede prever al escribir.
    return [account.name, account.institution, account.alias, account.lastFourDigits].some(
      (field) => field !== null && normalizeText(field).includes(term),
    );
  });
}

/**
 * Cuántos criterios difieren de los valores por defecto.
 *
 * Un valor vacío equivale al defecto: la URL omite los criterios que nadie ha tocado,
 * y contarlos como activos hacía que el indicador mintiera nada más cargar la vista.
 */
export function countActiveAccountFilters(filters: AccountFilters): number {
  let count = 0;
  if (normalizeText(filters.q)) count += 1;
  if (filters.type) count += 1;
  if (filters.currency) count += 1;
  if (filters.status !== DEFAULT_ACCOUNT_FILTERS.status) count += 1;
  return count;
}

export function accountFiltersFromParams(params: URLSearchParams): AccountFilters {
  const status = params.get("status") as AccountStatusFilter | null;
  return {
    q: params.get("q") ?? "",
    type: params.get("type") ?? "",
    currency: params.get("currency") ?? "",
    status: status && STATUS_VALUES.includes(status) ? status : DEFAULT_ACCOUNT_FILTERS.status,
  };
}

/** Solo serializa lo que difiere del defecto, para no ensuciar la URL. */
export function accountFiltersToParams(filters: AccountFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.q.trim()) params.set("q", filters.q.trim());
  if (filters.type) params.set("type", filters.type);
  if (filters.currency) params.set("currency", filters.currency);
  if (filters.status !== DEFAULT_ACCOUNT_FILTERS.status) params.set("status", filters.status);
  return params;
}
