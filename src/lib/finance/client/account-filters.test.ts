import { describe, expect, it } from "vitest";

import {
  accountFiltersFromParams,
  accountFiltersToParams,
  countActiveAccountFilters,
  DEFAULT_ACCOUNT_FILTERS,
  filterAccounts,
  normalizeText,
  type FilterableAccount,
} from "./account-filters";

const account = (overrides: Partial<FilterableAccount>): FilterableAccount => ({
  type: "debit",
  status: "active",
  name: "Nómina",
  institution: "BBVA",
  currency: "MXN",
  alias: null,
  lastFourDigits: null,
  ...overrides,
});

const accounts: FilterableAccount[] = [
  account({ name: "Nómina", institution: "BBVA", alias: "Principal", lastFourDigits: "4821" }),
  account({ name: "Ahorro", institution: "Banamex", currency: "USD", type: "savings" }),
  account({ name: "Tarjeta Oro", institution: "Citi", type: "credit", lastFourDigits: "9032" }),
  account({ name: "Vieja", institution: "Santander", status: "inactive" }),
];

describe("normalizeText", () => {
  it("strips accents and casing so plain typing matches accented names", () => {
    expect(normalizeText("  NÓMINA  ")).toBe("nomina");
    expect(normalizeText("Débito")).toBe("debito");
  });
});

describe("filterAccounts", () => {
  it("shows only active accounts by default", () => {
    const result = filterAccounts(accounts, DEFAULT_ACCOUNT_FILTERS);
    expect(result).toHaveLength(3);
    expect(result.every((item) => item.status === "active")).toBe(true);
  });

  it("matches text against name, institution, alias and last four digits", () => {
    const search = (q: string) =>
      filterAccounts(accounts, { ...DEFAULT_ACCOUNT_FILTERS, q, status: "all" }).map(
        (item) => item.name,
      );

    expect(search("nomina")).toEqual(["Nómina"]); // sin acento encuentra el acentuado
    expect(search("CITI")).toEqual(["Tarjeta Oro"]); // institución, insensible a mayúsculas
    expect(search("principal")).toEqual(["Nómina"]); // alias
    expect(search("9032")).toEqual(["Tarjeta Oro"]); // últimos cuatro dígitos
    expect(search("zzz")).toEqual([]);
  });

  it("combines every criterion instead of matching any of them", () => {
    const result = filterAccounts(accounts, {
      q: "a",
      type: "savings",
      currency: "USD",
      status: "all",
    });
    expect(result.map((item) => item.name)).toEqual(["Ahorro"]);

    // Mismo texto y tipo, pero moneda que esa cuenta no tiene.
    expect(
      filterAccounts(accounts, { q: "a", type: "savings", currency: "MXN", status: "all" }),
    ).toEqual([]);
  });

  it("does not match against fields that are null", () => {
    const withoutAlias = filterAccounts(accounts, {
      ...DEFAULT_ACCOUNT_FILTERS,
      q: "principal",
      status: "inactive",
    });
    expect(withoutAlias).toEqual([]);
  });
});

describe("countActiveAccountFilters", () => {
  it("counts nothing when every criterion is at its default", () => {
    expect(countActiveAccountFilters(DEFAULT_ACCOUNT_FILTERS)).toBe(0);
    // Espacios en blanco no son un filtro.
    expect(countActiveAccountFilters({ ...DEFAULT_ACCOUNT_FILTERS, q: "   " })).toBe(0);
  });

  it("counts each criterion that differs from the default", () => {
    expect(
      countActiveAccountFilters({ q: "uber", type: "credit", currency: "", status: "all" }),
    ).toBe(3);
  });
});

describe("account filter params", () => {
  it("round-trips through the URL", () => {
    const filters = { q: "oro", type: "credit", currency: "MXN", status: "all" as const };
    const params = accountFiltersToParams(filters);
    expect(accountFiltersFromParams(params)).toEqual(filters);
  });

  it("omits defaults from the URL and restores them when absent", () => {
    expect(accountFiltersToParams(DEFAULT_ACCOUNT_FILTERS).toString()).toBe("");
    expect(accountFiltersFromParams(new URLSearchParams())).toEqual(DEFAULT_ACCOUNT_FILTERS);
  });

  it("falls back to the default status when the URL carries garbage", () => {
    const parsed = accountFiltersFromParams(new URLSearchParams({ status: "deleted" }));
    expect(parsed.status).toBe("active");
  });
});
