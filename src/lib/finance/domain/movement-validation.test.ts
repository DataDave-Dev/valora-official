import { describe, expect, it } from "vitest";

import { validateMovementInput } from "./movement-validation";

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
