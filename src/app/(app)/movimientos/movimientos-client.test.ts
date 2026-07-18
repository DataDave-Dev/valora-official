import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
}));

import {
  createDefaultMovementForm,
  MovimientosClient,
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
  summary: [],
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

  it("renders the empty state and active-row actions", () => {
    const empty = renderToStaticMarkup(
      createElement(MovimientosClient, { initial, initialQuery: "status=active", accounts, categories }),
    );
    expect(empty).toContain("Aún no tienes movimientos en este periodo");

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
    expect(withMovement).toContain("Editar");
    expect(withMovement).toContain("Abrir acciones para Compra semanal");
  });
});
