import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));

import type { Budget, BudgetLimit } from "@/lib/finance/domain/budget";
import {
  consumedPercent,
  monthLabel,
  PresupuestosClient,
  shiftMonth,
} from "./presupuestos-client";

const limit = (overrides: Partial<BudgetLimit> = {}): BudgetLimit => ({
  id: "limit-1",
  categoryId: "cat-food",
  categoryName: "Despensa",
  amount: 6000,
  spent: 4200,
  ...overrides,
});

const budget = (overrides: Partial<Budget> = {}): Budget => ({
  id: "budget-1",
  scope: "category",
  monthlyTotal: null,
  currency: "MXN",
  month: "2026-07",
  limits: [limit()],
  spendingInOtherCurrencies: [],
  ...overrides,
});

function render(props: Partial<Parameters<typeof PresupuestosClient>[0]> = {}) {
  return renderToStaticMarkup(
    createElement(PresupuestosClient, {
      month: "2026-07",
      budget: budget(),
      categories: [{ id: "cat-fun", name: "Ocio" }],
      previous: null,
      ...props,
    }),
  );
}

describe("month helpers", () => {
  it("labels a month in Spanish", () => {
    expect(monthLabel("2026-07")).toContain("2026");
    expect(monthLabel("2026-07").toLowerCase()).toContain("julio");
  });

  it("shifts months across year boundaries", () => {
    expect(shiftMonth("2026-07", 1)).toBe("2026-08");
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
  });
});

describe("consumedPercent", () => {
  it("rounds the ratio between spent and assigned", () => {
    expect(consumedPercent(limit({ amount: 6000, spent: 4200 }))).toBe(70);
    expect(consumedPercent(limit({ amount: 1800, spent: 2100 }))).toBe(117);
  });

  it("caps a runaway overrun so the row cannot blow up the layout", () => {
    expect(consumedPercent(limit({ amount: 1, spent: 1_000_000 }))).toBe(999);
  });

  it("does not divide by zero", () => {
    expect(consumedPercent(limit({ amount: 0, spent: 500 }))).toBe(0);
  });
});

describe("presupuestos view", () => {
  it("shows each limit with its assigned amount and consumption", () => {
    const markup = render();
    expect(markup).toContain("Despensa");
    expect(markup).toContain("70%");
    expect(markup).toContain('role="progressbar"');
  });

  it("capitalizes only the first letter of the month label", () => {
    // `capitalize` pondria mayuscula en cada palabra: "Julio De 2026".
    expect(render()).not.toContain("capitalize");
    expect(monthLabel("2026-07")).toBe("julio de 2026");
  });

  it("communicates an overrun with text and icon, not colour alone", () => {
    const markup = render({
      budget: budget({ limits: [limit({ amount: 1800, spent: 2100, categoryName: "Ocio" })] }),
    });
    expect(markup).toContain("Excedido");
    expect(markup).toContain("117%");
  });

  it("offers to copy the previous month when the month is empty", () => {
    const markup = render({
      budget: null,
      previous: {
        month: "2026-06",
        currency: "MXN",
        limits: [limit()],
      },
    });
    expect(markup).toContain("Sin presupuesto para");
    expect(markup.toLowerCase()).toContain("copiar de");
    expect(markup).toContain("Agregar tope");
  });

  it("does not offer copying when there is no previous budget", () => {
    const markup = render({ budget: null, previous: null });
    expect(markup).toContain("Sin presupuesto para");
    expect(markup.toLowerCase()).not.toContain("copiar de");
  });

  it("does not render any dialog until the user opens one", () => {
    const markup = render({ budget: null, previous: null });
    expect(markup).not.toContain('role="dialog"');
  });

  it("discloses spending left out because of a currency mismatch", () => {
    const markup = render({
      budget: budget({ spendingInOtherCurrencies: [{ currency: "USD", total: 300 }] }),
    });
    expect(markup).toContain("otras monedas");
    expect(markup).toContain("MXN");
  });

  it("stays silent about other currencies when there are none", () => {
    expect(render()).not.toContain("otras monedas");
  });

  it("explains why adding is unavailable when every category has a limit", () => {
    const markup = render({ budget: null, previous: null, categories: [] });
    expect(markup).toContain("ya tienen tope este mes");
  });
});
