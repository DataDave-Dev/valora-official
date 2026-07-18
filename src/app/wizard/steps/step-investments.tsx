"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/finance/client/format";
import type { InvestmentDraft, InvestmentsDraft } from "@/lib/finance/domain/wizard";
import { COUNTRY_OPTIONS } from "@/lib/finance/domain/countries";
import { RISK_LABELS } from "../wizard-constants";
import { Field, FieldGroup, Select, TextInput } from "../components/field";
import { StepFooter } from "../components/step-footer";
import { StepHeader, DetailsToggle } from "../components/step-header";
import { EmptyState } from "../components/empty-state";

export type StepInvestmentsProps = {
  initial: InvestmentsDraft | undefined;
  baseCurrency: string | null;
  fieldErrors: ReadonlyArray<{ field: string; message: string }>;
  onAdvance: (investments: InvestmentDraft[]) => void;
  onSkip: () => void;
  isSubmitting: boolean;
};

const EMPTY_INVESTMENT: InvestmentDraft = {
  name: "",
  investmentType: "",
  institution: "",
  currency: "USD",
  currentValue: 0,
};

function uniqueId(): string {
  return `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function StepInvestments({
  initial,
  baseCurrency,
  fieldErrors,
  onAdvance,
  onSkip,
  isSubmitting,
}: StepInvestmentsProps) {
  const [investments, setInvestments] = useState<InvestmentDraft[]>(
    initial?.investments ?? [],
  );
  const [confirmingSkip, setConfirmingSkip] = useState(false);
  const [showOptional, setShowOptional] = useState<Record<string, boolean>>({});

  function handleAdd(): void {
    setInvestments((prev) => [
      ...prev,
      { ...EMPTY_INVESTMENT, id: uniqueId(), currency: baseCurrency ?? "USD" },
    ]);
  }

  function handleUpdate(id: string, patch: Partial<InvestmentDraft>): void {
    setInvestments((prev) =>
      prev.map((i) => (i.id === id ? { ...i, ...patch } : i)),
    );
  }

  function handleRemove(id: string): void {
    setInvestments((prev) => prev.filter((i) => i.id !== id));
  }

  function fieldError(prefix: string, field: string): string | null {
    const match = fieldErrors.find((f) => f.field === `${prefix}.${field}`);
    return match?.message ?? null;
  }

  return (
    <div className="space-y-6">
      <StepHeader
        title="Inversiones"
        description="Registra cada inversion. Lo minimo es nombre, tipo, institucion, moneda y valor actual."
      />

      {investments.length === 0 ? (
        <EmptyState
          title="Sin inversiones"
          description="Si tienes ETFs, acciones, fondos o cripto, agregalas para visualizar tu patrimonio."
          action={
            <Button type="button" variant="outline" onClick={handleAdd} disabled={isSubmitting}>
              <Plus className="size-3.5" aria-hidden="true" />
              Agregar primera inversion
            </Button>
          }
        />
      ) : (
        <ul className="space-y-4">
          {investments.map((inv, index) => {
            const optionalOpen = !!showOptional[inv.id ?? ""];
            return (
              <li
                key={inv.id}
                className="rounded-xl border border-border bg-card p-5 shadow-sm"
              >
                <header className="mb-5 flex items-start justify-between gap-3">
                  <p className="text-sm font-semibold text-foreground">
                    Inversion {index + 1}
                  </p>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => handleRemove(inv.id!)}
                    aria-label="Eliminar inversion"
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  </Button>
                </header>

                <FieldGroup>
                  <Field
                    label="Nombre"
                    required
                    error={fieldError(`investments[${index}]`, "name") ?? undefined}
                  >
                    <TextInput
                      value={inv.name}
                      onChange={(e) =>
                        handleUpdate(inv.id!, { name: e.target.value })
                      }
                      placeholder="Ej. ETF S&P 500"
                      invalid={!!fieldError(`investments[${index}]`, "name")}
                    />
                  </Field>

                  <Field
                    label="Tipo"
                    required
                    hint="ETF, accion, fondo, cripto"
                    error={
                      fieldError(`investments[${index}]`, "investmentType") ?? undefined
                    }
                  >
                    <TextInput
                      value={inv.investmentType}
                      onChange={(e) =>
                        handleUpdate(inv.id!, { investmentType: e.target.value })
                      }
                      invalid={!!fieldError(`investments[${index}]`, "investmentType")}
                    />
                  </Field>

                  <Field
                    label="Institucion o plataforma"
                    required
                    error={
                      fieldError(`investments[${index}]`, "institution") ?? undefined
                    }
                  >
                    <TextInput
                      value={inv.institution}
                      onChange={(e) =>
                        handleUpdate(inv.id!, { institution: e.target.value })
                      }
                      placeholder="Ej. GBM, Binance"
                      invalid={!!fieldError(`investments[${index}]`, "institution")}
                    />
                  </Field>

                  <Field
                    label="Moneda"
                    required
                    error={fieldError(`investments[${index}]`, "currency") ?? undefined}
                  >
                    <Select
                      value={inv.currency}
                      onChange={(e) =>
                        handleUpdate(inv.id!, { currency: e.target.value.toUpperCase() })
                      }
                      invalid={!!fieldError(`investments[${index}]`, "currency")}
                    >
                      {COUNTRY_OPTIONS.map((c) => (
                        <option key={c.currency} value={c.currency}>
                          {c.currency} - {c.currencyName}
                        </option>
                      ))}
                    </Select>
                  </Field>

                  <Field
                    label="Valor actual"
                    required
                    className="sm:col-span-2"
                    hint={inv.currentValue > 0 ? formatMoney(inv.currentValue, inv.currency) : "Cuanto vale hoy"}
                    error={
                      fieldError(`investments[${index}]`, "currentValue") ?? undefined
                    }
                  >
                    <TextInput
                      type="number"
                      inputMode="decimal"
                      value={inv.currentValue || ""}
                      onChange={(e) =>
                        handleUpdate(inv.id!, {
                          currentValue:
                            e.target.value === "" ? 0 : Number(e.target.value),
                        })
                      }
                      prefix={inv.currency}
                      invalid={!!fieldError(`investments[${index}]`, "currentValue")}
                    />
                  </Field>
                </FieldGroup>

                <div className="mt-5 border-t border-border pt-3">
                  <DetailsToggle
                    open={optionalOpen}
                    onToggle={() =>
                      setShowOptional((prev) => ({
                        ...prev,
                        [inv.id!]: !optionalOpen,
                      }))
                    }
                  />
                </div>

                {optionalOpen && (
                  <div className="mt-4">
                    <FieldGroup>
                      <Field label="Monto inicial" optional>
                        <TextInput
                          type="number"
                          inputMode="decimal"
                          value={inv.initialAmount ?? ""}
                          onChange={(e) =>
                            handleUpdate(inv.id!, {
                              initialAmount:
                                e.target.value === "" ? null : Number(e.target.value),
                            })
                          }
                          prefix={inv.currency}
                        />
                      </Field>

                      <Field label="Retorno esperado" optional hint="Porcentaje anual">
                        <TextInput
                          type="number"
                          inputMode="decimal"
                          value={inv.expectedReturn ?? ""}
                          onChange={(e) =>
                            handleUpdate(inv.id!, {
                              expectedReturn:
                                e.target.value === "" ? null : Number(e.target.value),
                            })
                          }
                          suffix="%"
                        />
                      </Field>

                      <Field label="Riesgo" optional>
                        <Select
                          value={inv.risk ?? ""}
                          onChange={(e) =>
                            handleUpdate(inv.id!, {
                              risk:
                                (e.target.value as "low" | "medium" | "high" | "") || null,
                            })
                          }
                        >
                          <option value="">Sin definir</option>
                          {(Object.keys(RISK_LABELS) as Array<"low" | "medium" | "high">).map(
                            (k) => (
                              <option key={k} value={k}>
                                {RISK_LABELS[k]}
                              </option>
                            ),
                          )}
                        </Select>
                      </Field>

                      <Field label="Notas" optional className="sm:col-span-2">
                        <TextInput
                          value={inv.notes ?? ""}
                          onChange={(e) =>
                            handleUpdate(inv.id!, { notes: e.target.value || null })
                          }
                        />
                      </Field>
                    </FieldGroup>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {investments.length > 0 && (
        <Button
          type="button"
          variant="outline"
          onClick={handleAdd}
          disabled={isSubmitting}
        >
          <Plus className="size-3.5" aria-hidden="true" />
          Agregar otra inversion
        </Button>
      )}

      <StepFooter
        confirmingSkip={confirmingSkip}
        isSubmitting={isSubmitting}
        onConfirmSkip={() => setConfirmingSkip(true)}
        onSkip={onSkip}
        onCancelSkip={() => setConfirmingSkip(false)}
        onSubmit={() => onAdvance(investments)}
      />
    </div>
  );
}
