"use client";

import { useState } from "react";
import type { CountryCurrencyDraft } from "@/lib/finance/domain/wizard";
import { COUNTRY_OPTIONS, type CountryOption } from "@/lib/finance/domain/countries";
import { Field, FieldGroup, Select } from "../components/field";
import { StepFooter } from "../components/step-footer";
import { StepHeader } from "../components/step-header";

export type StepCountryCurrencyProps = {
  initial: CountryCurrencyDraft | null;
  fieldErrors: ReadonlyArray<{ field: string; message: string }>;
  onAdvance: (payload: CountryCurrencyDraft) => void;
  onSkip: () => void;
  isSubmitting: boolean;
};

function findCountry(code: string | null): CountryOption | null {
  if (!code) return null;
  return COUNTRY_OPTIONS.find((c) => c.code === code) ?? null;
}

function findCurrency(code: string): CountryOption | null {
  return COUNTRY_OPTIONS.find((c) => c.currency === code) ?? null;
}

export function StepCountryCurrency({
  initial,
  fieldErrors,
  onAdvance,
  onSkip,
  isSubmitting,
}: StepCountryCurrencyProps) {
  const initialCountry = findCountry(initial?.country ?? null);
  const initialCurrency = findCurrency(initial?.currency ?? initialCountry?.currency ?? "MXN");
  const [country, setCountry] = useState<string>(initialCountry?.code ?? "MX");
  const [currency, setCurrency] = useState<string>(initial?.currency ?? initialCurrency?.currency ?? "MXN");
  const [confirmingSkip, setConfirmingSkip] = useState(false);

  const countryFieldError = fieldErrors.find((f) => f.field === "country");
  const currencyFieldError = fieldErrors.find((f) => f.field === "currency");

  function handleCountryChange(value: string): void {
    setCountry(value);
    const found = COUNTRY_OPTIONS.find((c) => c.code === value);
    if (found) setCurrency(found.currency);
  }

  function handleSubmit(): void {
    onAdvance({ country, currency });
  }

  return (
    <div className="space-y-6">
      <StepHeader
        title="Pais y moneda base"
        description="Define la moneda principal para tus reportes. Las cuentas, prestamos e inversiones pueden mantener su propia moneda sin conversion."
      />

      <FieldGroup>
        <Field label="Pais" required error={countryFieldError?.message}>
          <Select
            value={country}
            onChange={(e) => handleCountryChange(e.target.value)}
            invalid={!!countryFieldError}
          >
            {COUNTRY_OPTIONS.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Moneda base" required error={currencyFieldError?.message}>
          <Select
            value={currency}
            onChange={(e) => setCurrency(e.target.value.toUpperCase())}
            invalid={!!currencyFieldError}
          >
            {COUNTRY_OPTIONS.map((c) => (
              <option key={c.currency} value={c.currency}>
                {c.currency} - {c.currencyName}
              </option>
            ))}
          </Select>
        </Field>
      </FieldGroup>

      <aside className="rounded-lg border border-dashed border-border bg-muted/30 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
        Podras cambiar esta moneda despues desde tu perfil. Las cuentas en
        otra divisa se mostraran con su propio simbolo en reportes
        especificos.
      </aside>

      <StepFooter
        confirmingSkip={confirmingSkip}
        isSubmitting={isSubmitting}
        onConfirmSkip={() => setConfirmingSkip(true)}
        onSkip={onSkip}
        onCancelSkip={() => setConfirmingSkip(false)}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
