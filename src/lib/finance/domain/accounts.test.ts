import { describe, expect, it } from "vitest";

import { validateAccountInput, validateAccountsDraft } from "./accounts";

describe("validateAccountInput", () => {
  it("normalizes a valid account and enforces credit requirements", () => {
    const valid = validateAccountInput({
      type: "credit",
      name: "Visa Oro",
      institution: "BBVA",
      currency: "mxn",
      creditLimit: 25000,
      statementClosingDay: 10,
      paymentDueDay: 25,
      lastFourDigits: "1234",
    });

    expect(valid).toMatchObject({
      ok: true,
      value: {
        currency: "MXN",
        lastFourDigits: "1234",
      },
    });

    const invalid = validateAccountInput({
      type: "credit",
      name: "Visa Oro",
      institution: "BBVA",
      currency: "MXN",
    });
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) {
      expect(invalid.errors.some((error) => error.field === "root.creditLimit")).toBe(true);
      expect(invalid.errors.some((error) => error.field === "root.statementClosingDay")).toBe(true);
      expect(invalid.errors.some((error) => error.field === "root.paymentDueDay")).toBe(true);
    }
  });
});

describe("validateAccountsDraft", () => {
  it("returns indexed field errors for wizard drafts", () => {
    const result = validateAccountsDraft({
      accounts: [{ type: "debit", name: "", institution: "", currency: "bad" }],
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors).toContainEqual({
        field: "accounts[0].name",
        message: "El nombre es obligatorio.",
      });
    }
  });
});
