import { describe, expect, it } from "vitest";

import {
  createDefaultMovementListSearchParams,
  parseMovementListFilters,
  validateMovementInput,
} from "./movement-validation";

const validMovement = {
  type: "expense",
  amount: 123.45,
  currency: "mxn",
  occurredAt: "2026-07-17T12:00:00.000Z",
  accountId: "account-id",
  categoryId: "category-id",
  subcategoryId: null,
  description: "Despensa",
  notes: null,
};

describe("validateMovementInput", () => {
  it("normalizes valid input and rejects invalid required fields", () => {
    const accepted = validateMovementInput(validMovement);
    expect(accepted).toMatchObject({
      ok: true,
      value: { currency: "MXN", description: "Despensa" },
    });

    const rejected = validateMovementInput({ ...validMovement, amount: 0 });
    expect(rejected.ok).toBe(false);
    if (!rejected.ok) {
      expect(rejected.errors).toContainEqual({
        field: "amount",
        message: "El monto debe ser mayor a cero.",
      });
    }
  });
});

describe("parseMovementListFilters", () => {
  it("defaults list filters to the current month and active status", () => {
    const defaults = createDefaultMovementListSearchParams(new Date("2026-07-18T12:00:00.000Z"));
    expect(defaults.toString()).toBe("from=2026-07-01&to=2026-07-31&status=active");

    const parsed = parseMovementListFilters(new URLSearchParams(defaults));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.value.status).toBe("active");
      expect(parsed.value.from?.toISOString()).toBe("2026-07-01T00:00:00.000Z");
      expect(parsed.value.to?.toISOString()).toBe("2026-07-31T23:59:59.999Z");
    }
  });
});
