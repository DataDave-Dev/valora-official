const ISO_CURRENCY = /^[A-Z]{3}$/;

export type Locale = "es-MX" | "en-US";

const DEFAULT_LOCALE: Locale = "es-MX";

const cache = new Map<string, Intl.NumberFormat>();

function getFormatter(currency: string, locale: Locale): Intl.NumberFormat {
  const key = `${locale}:${currency}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const fmt = new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  });
  cache.set(key, fmt);
  return fmt;
}

export function formatMoney(
  amount: number,
  currency: string,
  locale: Locale = DEFAULT_LOCALE,
): string {
  if (!Number.isFinite(amount)) return "—";
  if (!ISO_CURRENCY.test(currency.toUpperCase())) return `${amount.toFixed(2)} ${currency}`;
  return getFormatter(currency.toUpperCase(), locale).format(amount);
}

export function formatMoneyCompact(
  amount: number,
  currency: string,
  locale: Locale = DEFAULT_LOCALE,
): string {
  if (!Number.isFinite(amount)) return "—";
  if (!ISO_CURRENCY.test(currency.toUpperCase())) return `${amount.toFixed(0)} ${currency}`;
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: currency.toUpperCase(),
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(amount);
}

export function formatPercent(
  rate: number,
  locale: Locale = DEFAULT_LOCALE,
  fractionDigits = 2,
): string {
  if (!Number.isFinite(rate)) return "—";
  return new Intl.NumberFormat(locale, {
    style: "percent",
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(rate / 100);
}

export function safeCurrency(value: string | null | undefined): string {
  if (!value) return "USD";
  const upper = value.toUpperCase();
  return ISO_CURRENCY.test(upper) ? upper : "USD";
}
