const ISO_CURRENCY = /^[A-Z]{3}$/;

export type CurrencyContext = {
  userId: string;
  baseCurrency: string | null;
  baseCountry: string | null;
};

export type CurrencyResolution = {
  currency: string;
  source: "base" | "entity";
};

export function normalizeCurrencyCode(
  value: string | null | undefined,
): string | null {
  if (!value) return null;
  const upper = value.toUpperCase();
  return ISO_CURRENCY.test(upper) ? upper : null;
}

export function isValidCurrencyCode(value: unknown): value is string {
  return typeof value === "string" && ISO_CURRENCY.test(value.toUpperCase());
}

export function resolveEntityCurrency(input: {
  entityCurrency: string | null | undefined;
  baseCurrency: string | null | undefined;
}): CurrencyResolution {
  const entity = normalizeCurrencyCode(input.entityCurrency);
  if (entity) return { currency: entity, source: "entity" };
  const base = normalizeCurrencyCode(input.baseCurrency);
  if (base) return { currency: base, source: "base" };
  return { currency: "USD", source: "base" };
}
