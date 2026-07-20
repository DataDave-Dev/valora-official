import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
}));

import { DEFAULT_ACCOUNT_FILTERS } from "@/lib/finance/client/account-filters";
import { ACCOUNT_TYPE_DESCRIPTIONS } from "@/app/wizard/wizard-constants";
import { CuentasClient, type AccountViewModel } from "./cuentas-client";

const account: AccountViewModel = {
  id: "account-1",
  type: "debit",
  status: "active",
  name: "Nomina BBVA",
  institution: "BBVA",
  currency: "MXN",
  alias: "Principal",
  lastFourDigits: "4821",
  notes: "Deposito de nomina cada quincena",
  currentBalance: 12340,
  initialBalance: null,
  statementBalance: null,
  creditLimit: null,
  statementClosingDay: null,
  paymentDueDay: null,
  minimumPayment: null,
  paymentToAvoidInterest: null,
  interestRate: null,
  annualFee: null,
  inactiveAt: null,
};

function render(accounts: AccountViewModel[]) {
  return renderToStaticMarkup(
    createElement(CuentasClient, {
      accounts,
      initialOpenCreate: false,
      initialFilters: DEFAULT_ACCOUNT_FILTERS,
    }),
  );
}

describe("cuentas client", () => {
  it("renders an account row without aggregates or template copy", () => {
    const markup = render([account]);

    expect(markup).toContain("Nomina BBVA");
    expect(markup).toContain("BBVA");
    expect(markup).toContain("****4821");
    // Las notas son contenido del usuario y se conservan.
    expect(markup).toContain("Deposito de nomina cada quincena");

    // Los agregados y el texto de onboarding se fueron a la basura.
    expect(markup).not.toContain("Total de cuentas");
    expect(markup).not.toContain("Como usar este modulo");
    // Descripcion de plantilla asociada al tipo de cuenta: se lee de la constante para que
    // el test no pase en vano si ese texto cambia.
    expect(markup).not.toContain(ACCOUNT_TYPE_DESCRIPTIONS[account.type]);
  });

  it("starts with the filters panel closed and no active filter indicator", () => {
    const markup = render([account]);

    expect(markup).toContain("Filtros");
    expect(markup).toContain('aria-expanded="false"');
    expect(markup).not.toContain('aria-label="Filtros de cuentas"');
    expect(markup).not.toContain("filtros activos");
    expect(markup).not.toContain("Limpiar filtros");
  });

  it("distinguishes having no accounts from having no matches", () => {
    expect(render([])).toContain("Todavia no has cargado cuentas");

    const filteredOut = renderToStaticMarkup(
      createElement(CuentasClient, {
        accounts: [account],
        initialOpenCreate: false,
        initialFilters: { ...DEFAULT_ACCOUNT_FILTERS, q: "no-existe" },
      }),
    );
    expect(filteredOut).toContain("No hay cuentas para este filtro");
    expect(filteredOut).toContain("Limpiar filtros");
  });
});
