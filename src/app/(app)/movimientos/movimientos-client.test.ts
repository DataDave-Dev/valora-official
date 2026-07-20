import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
}));

import {
  countActiveFilters,
  createDefaultMovementForm,
  MovimientosClient,
  nextCaptureForm,
  todayInputValue,
  toMovementPayload,
} from "./movimientos-client";

const accounts = [{ id: "account-1", name: "Principal", currency: "MXN" }];
const categories = [{
  id: "category-1",
  kind: "expense" as const,
  name: "Despensa",
  subcategories: [],
}];

const initial = {
  items: [],
  pagination: { nextCursor: null },
};

describe("movimientos client", () => {
  it("prepares a valid payload from the shared form and rejects incomplete data", () => {
    const form = createDefaultMovementForm(accounts, categories);
    const payload = toMovementPayload({
      ...form,
      amount: "120.50",
      occurredAt: "2026-07-17",
      description: "Despensa semanal",
      notes: "  Mercado  ",
    });

    expect(payload).toMatchObject({
      amount: 120.5,
      currency: "MXN",
      description: "Despensa semanal",
      notes: "Mercado",
    });
    expect(toMovementPayload({ ...form, amount: "0" })).toBeNull();
  });

  it("rejects a future date and accepts today", () => {
    const form = {
      ...createDefaultMovementForm(accounts, categories),
      amount: "10",
      description: "Café",
    };
    const today = todayInputValue();
    const tomorrow = todayInputValue(new Date(Date.now() + 86_400_000));

    expect(toMovementPayload({ ...form, occurredAt: tomorrow })).toBeNull();
    expect(toMovementPayload({ ...form, occurredAt: today })).not.toBeNull();
  });

  it("carries over the repeated fields into the next capture and clears the rest", () => {
    const previous = {
      ...createDefaultMovementForm(accounts, categories),
      amount: "120.50",
      occurredAt: "2026-07-17",
      description: "Despensa semanal",
      notes: "Mercado",
    };

    const next = nextCaptureForm(accounts, categories, previous);

    expect(next).toMatchObject({
      type: previous.type,
      accountId: previous.accountId,
      currency: previous.currency,
      categoryId: previous.categoryId,
      occurredAt: "2026-07-17",
      amount: "",
      description: "",
      notes: null,
      subcategoryId: null,
    });
  });

  it("counts only the criteria that differ from the default query", () => {
    const defaults = new URLSearchParams({ from: "2026-07-01", to: "2026-07-31", status: "active" });

    expect(countActiveFilters(new URLSearchParams(defaults), defaults)).toBe(0);
    // La URL omite from/to mientras nadie toque el periodo: ausente = por defecto.
    expect(countActiveFilters(new URLSearchParams({ status: "active" }), defaults)).toBe(0);
    expect(
      countActiveFilters(
        new URLSearchParams({ from: "2026-07-01", to: "2026-07-31", status: "all", q: "uber" }),
        defaults,
      ),
    ).toBe(2);
  });

  it("renders the empty state and active-row actions without opening the editor", () => {
    const empty = renderToStaticMarkup(
      createElement(MovimientosClient, { initial, initialQuery: "status=active", accounts, categories }),
    );
    expect(empty).toContain("Registrar movimiento");
    expect(empty).toContain("Aún no tienes movimientos en este periodo");
    // El formulario vive en un modal: no se renderiza hasta que el usuario lo abre.
    expect(empty).not.toContain('role="dialog"');
    expect(empty).not.toContain("movement-amount");
    // La vista deja de mostrar agregados del periodo; eso vive en Reportes.
    expect(empty).not.toContain("Resumen del periodo");

    const withMovement = renderToStaticMarkup(
      createElement(MovimientosClient, {
        initial: {
          ...initial,
          items: [{
            id: "movement-1",
            type: "expense" as const,
            amount: 120,
            currency: "MXN",
            occurredAt: "2026-07-17T12:00:00.000Z",
            accountId: "account-1",
            accountName: "Principal",
            categoryId: "category-1",
            categoryName: "Despensa",
            subcategoryId: null,
            subcategoryName: null,
            description: "Compra semanal",
            notes: null,
            status: "active" as const,
            cancellationReason: null,
            cancelledAt: null,
          }],
        },
        initialQuery: "status=active",
        accounts,
        categories,
      }),
    );
    expect(withMovement).toContain("Compra semanal");
    expect(withMovement).toContain("Abrir acciones para Compra semanal");
  });
});
