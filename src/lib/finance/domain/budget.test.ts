import { describe, expect, it } from "vitest";

import {
  budgetMonthFromKey,
  budgetMonthKey,
  currentBudgetMonth,
  parseBudgetMonthParam,
  previousBudgetMonth,
  validateBudgetLimitInput,
} from "./budget";

describe("budget month ranges", () => {
  it("anchors the period to the whole month in UTC", () => {
    const month = budgetMonthFromKey("2026-07");
    expect(month?.periodStart.toISOString()).toBe("2026-07-01T00:00:00.000Z");
    expect(month?.periodEnd.toISOString()).toBe("2026-07-31T23:59:59.999Z");
  });

  it("handles February and leap years", () => {
    expect(budgetMonthFromKey("2026-02")?.periodEnd.toISOString()).toBe(
      "2026-02-28T23:59:59.999Z",
    );
    expect(budgetMonthFromKey("2028-02")?.periodEnd.toISOString()).toBe(
      "2028-02-29T23:59:59.999Z",
    );
  });

  it("rolls December over into the next year", () => {
    expect(budgetMonthFromKey("2026-12")?.periodEnd.toISOString()).toBe(
      "2026-12-31T23:59:59.999Z",
    );
  });

  it("rejects malformed or impossible months", () => {
    expect(budgetMonthFromKey("2026-13")).toBeNull();
    expect(budgetMonthFromKey("2026-00")).toBeNull();
    expect(budgetMonthFromKey("2026-7")).toBeNull();
    expect(budgetMonthFromKey("julio")).toBeNull();
  });

  it("derives the key from any instant inside the month", () => {
    expect(budgetMonthKey(new Date("2026-07-31T23:59:59.000Z"))).toBe("2026-07");
    expect(budgetMonthKey(new Date("2026-01-01T00:00:00.000Z"))).toBe("2026-01");
  });

  it("steps back a month, crossing the year boundary", () => {
    expect(previousBudgetMonth(budgetMonthFromKey("2026-07")!).key).toBe("2026-06");
    expect(previousBudgetMonth(budgetMonthFromKey("2026-01")!).key).toBe("2025-12");
  });

  it("resolves the current month from a given instant", () => {
    expect(currentBudgetMonth(new Date("2026-07-20T18:00:00.000Z")).key).toBe("2026-07");
  });
});

describe("parseBudgetMonthParam", () => {
  const now = new Date("2026-07-20T18:00:00.000Z");

  it("defaults to the current month when the parameter is absent", () => {
    for (const raw of [null, undefined, ""]) {
      const parsed = parseBudgetMonthParam(raw, now);
      expect(parsed.ok).toBe(true);
      if (parsed.ok) expect(parsed.value.key).toBe("2026-07");
    }
  });

  it("rejects a malformed month instead of silently falling back to today", () => {
    const parsed = parseBudgetMonthParam("2026-13", now);
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) {
      expect(parsed.errors).toContainEqual({
        field: "periodo",
        message: "El periodo debe tener el formato AAAA-MM.",
      });
    }
  });

  it("accepts a well-formed month", () => {
    const parsed = parseBudgetMonthParam(" 2025-11 ", now);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) expect(parsed.value.key).toBe("2025-11");
  });
});

describe("validateBudgetLimitInput", () => {
  it("accepts a well-formed limit", () => {
    const result = validateBudgetLimitInput({ categoryId: "category-1", amount: 1500 });
    expect(result).toEqual({ ok: true, value: { categoryId: "category-1", amount: 1500 } });
  });

  it("rejects amounts that are not positive numbers", () => {
    for (const amount of [0, -10, Number.NaN, "abc"]) {
      const result = validateBudgetLimitInput({ categoryId: "category-1", amount });
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.errors).toContainEqual({
          field: "amount",
          message: "El monto debe ser mayor a cero.",
        });
      }
    }
  });

  it("requires a category", () => {
    const result = validateBudgetLimitInput({ categoryId: "   ", amount: 100 });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors).toContainEqual({
        field: "categoryId",
        message: "La categoria es obligatoria.",
      });
    }
  });

  it("does not crash on a non-object payload", () => {
    expect(validateBudgetLimitInput(null).ok).toBe(false);
    expect(validateBudgetLimitInput("nope").ok).toBe(false);
  });
});
