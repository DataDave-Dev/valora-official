import { describe, expect, it } from "vitest";
import { resolveEntityCurrency } from "./currency";
import { formatMoney } from "../client/format";

function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

describe("currency formatting", () => {
  it("prefers entity currency over base currency", () => {
    expect(
      resolveEntityCurrency({ entityCurrency: "mxn", baseCurrency: "usd" }),
    ).toEqual({ currency: "MXN", source: "entity" });
  });

  it("falls back to base currency when entity currency is missing", () => {
    expect(
      resolveEntityCurrency({ entityCurrency: null, baseCurrency: "usd" }),
    ).toEqual({ currency: "USD", source: "base" });
  });

  it("formats different currencies without converting amount", () => {
    const usd = formatMoney(1234.56, "USD", "en-US");
    const eur = formatMoney(1234.56, "EUR", "en-US");

    expect(digitsOnly(usd)).toBe(digitsOnly(eur));
    expect(usd).not.toBe(eur);
  });
});
