"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/finance/client/format";
import type { LoanDraft, LoansDraft } from "@/lib/finance/domain/wizard";
import { COUNTRY_OPTIONS } from "@/lib/finance/domain/countries";
import { Field, FieldGroup, Select, TextInput } from "../components/field";
import { StepFooter } from "../components/step-footer";
import { StepHeader, DetailsToggle } from "../components/step-header";
import { EmptyState } from "../components/empty-state";

export type StepLoansProps = {
  initial: LoansDraft | undefined;
  baseCurrency: string | null;
  fieldErrors: ReadonlyArray<{ field: string; message: string }>;
  onAdvance: (loans: LoanDraft[]) => void;
  onSkip: () => void;
  isSubmitting: boolean;
};

const EMPTY_LOAN: LoanDraft = {
  name: "",
  lender: "",
  currency: "USD",
  outstandingBalance: 0,
};

function uniqueId(): string {
  return `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function StepLoans({
  initial,
  baseCurrency,
  fieldErrors,
  onAdvance,
  onSkip,
  isSubmitting,
}: StepLoansProps) {
  const [loans, setLoans] = useState<LoanDraft[]>(initial?.loans ?? []);
  const [confirmingSkip, setConfirmingSkip] = useState(false);
  const [showOptional, setShowOptional] = useState<Record<string, boolean>>({});

  function handleAdd(): void {
    setLoans((prev) => [
      ...prev,
      { ...EMPTY_LOAN, id: uniqueId(), currency: baseCurrency ?? "USD" },
    ]);
  }

  function handleUpdate(id: string, patch: Partial<LoanDraft>): void {
    setLoans((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  }

  function handleRemove(id: string): void {
    setLoans((prev) => prev.filter((l) => l.id !== id));
  }

  function fieldError(prefix: string, field: string): string | null {
    const match = fieldErrors.find((f) => f.field === `${prefix}.${field}`);
    return match?.message ?? null;
  }

  return (
    <div className="space-y-6">
      <StepHeader
        title="Prestamos"
        description="Captura cada prestamo. Lo minimo es nombre, acreedor, moneda y saldo pendiente."
      />

      {loans.length === 0 ? (
        <EmptyState
          title="Sin prestamos"
          description="Si tienes algun credito activo, agregalo para llevar control de saldos y pagos."
          action={
            <Button type="button" variant="outline" onClick={handleAdd} disabled={isSubmitting}>
              <Plus className="size-3.5" aria-hidden="true" />
              Agregar primer prestamo
            </Button>
          }
        />
      ) : (
        <ul className="space-y-4">
          {loans.map((loan, index) => {
            const optionalOpen = !!showOptional[loan.id ?? ""];
            return (
              <li
                key={loan.id}
                className="rounded-xl border border-border bg-card p-5 shadow-sm"
              >
                <header className="mb-5 flex items-start justify-between gap-3">
                  <p className="text-sm font-semibold text-foreground">
                    Prestamo {index + 1}
                  </p>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => handleRemove(loan.id!)}
                    aria-label="Eliminar prestamo"
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  </Button>
                </header>

                <FieldGroup>
                  <Field
                    label="Nombre"
                    required
                    error={fieldError(`loans[${index}]`, "name") ?? undefined}
                  >
                    <TextInput
                      value={loan.name}
                      onChange={(e) =>
                        handleUpdate(loan.id!, { name: e.target.value })
                      }
                      placeholder="Ej. Auto"
                      invalid={!!fieldError(`loans[${index}]`, "name")}
                    />
                  </Field>

                  <Field
                    label="Acreedor"
                    required
                    hint="Banco, financiera o persona"
                    error={fieldError(`loans[${index}]`, "lender") ?? undefined}
                  >
                    <TextInput
                      value={loan.lender}
                      onChange={(e) =>
                        handleUpdate(loan.id!, { lender: e.target.value })
                      }
                      placeholder="Ej. Banco X"
                      invalid={!!fieldError(`loans[${index}]`, "lender")}
                    />
                  </Field>

                  <Field
                    label="Moneda"
                    required
                    error={fieldError(`loans[${index}]`, "currency") ?? undefined}
                  >
                    <Select
                      value={loan.currency}
                      onChange={(e) =>
                        handleUpdate(loan.id!, { currency: e.target.value.toUpperCase() })
                      }
                      invalid={!!fieldError(`loans[${index}]`, "currency")}
                    >
                      {COUNTRY_OPTIONS.map((c) => (
                        <option key={c.currency} value={c.currency}>
                          {c.currency} - {c.currencyName}
                        </option>
                      ))}
                    </Select>
                  </Field>

                  <Field
                    label="Saldo pendiente"
                    required
                    hint={loan.outstandingBalance > 0 ? formatMoney(loan.outstandingBalance, loan.currency) : "Cuanto debes actualmente"}
                    error={
                      fieldError(`loans[${index}]`, "outstandingBalance") ?? undefined
                    }
                  >
                    <TextInput
                      type="number"
                      inputMode="decimal"
                      value={loan.outstandingBalance || ""}
                      onChange={(e) =>
                        handleUpdate(loan.id!, {
                          outstandingBalance:
                            e.target.value === "" ? 0 : Number(e.target.value),
                        })
                      }
                      prefix={loan.currency}
                      invalid={!!fieldError(`loans[${index}]`, "outstandingBalance")}
                    />
                  </Field>
                </FieldGroup>

                <div className="mt-5 border-t border-border pt-3">
                  <DetailsToggle
                    open={optionalOpen}
                    onToggle={() =>
                      setShowOptional((prev) => ({
                        ...prev,
                        [loan.id!]: !optionalOpen,
                      }))
                    }
                  />
                </div>

                {optionalOpen && (
                  <div className="mt-4">
                    <FieldGroup>
                      <Field label="Tipo" optional>
                        <TextInput
                          value={loan.loanType ?? ""}
                          onChange={(e) =>
                            handleUpdate(loan.id!, {
                              loanType: e.target.value || null,
                            })
                          }
                          placeholder="Hipotecario, auto, personal"
                        />
                      </Field>

                      <Field label="Monto original" optional>
                        <TextInput
                          type="number"
                          inputMode="decimal"
                          value={loan.originalAmount ?? ""}
                          onChange={(e) =>
                            handleUpdate(loan.id!, {
                              originalAmount:
                                e.target.value === "" ? null : Number(e.target.value),
                            })
                          }
                          prefix={loan.currency}
                        />
                      </Field>

                      <Field label="Tasa de interes" optional hint="Anual, en porcentaje">
                        <TextInput
                          type="number"
                          inputMode="decimal"
                          value={loan.interestRate ?? ""}
                          onChange={(e) =>
                            handleUpdate(loan.id!, {
                              interestRate:
                                e.target.value === "" ? null : Number(e.target.value),
                            })
                          }
                          suffix="%"
                        />
                      </Field>

                      <Field label="Pago mensual" optional>
                        <TextInput
                          type="number"
                          inputMode="decimal"
                          value={loan.monthlyPayment ?? ""}
                          onChange={(e) =>
                            handleUpdate(loan.id!, {
                              monthlyPayment:
                                e.target.value === "" ? null : Number(e.target.value),
                            })
                          }
                          prefix={loan.currency}
                        />
                      </Field>

                      <Field label="Notas" optional className="sm:col-span-2">
                        <TextInput
                          value={loan.notes ?? ""}
                          onChange={(e) =>
                            handleUpdate(loan.id!, { notes: e.target.value || null })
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

      {loans.length > 0 && (
        <Button
          type="button"
          variant="outline"
          onClick={handleAdd}
          disabled={isSubmitting}
        >
          <Plus className="size-3.5" aria-hidden="true" />
          Agregar otro prestamo
        </Button>
      )}

      <StepFooter
        confirmingSkip={confirmingSkip}
        isSubmitting={isSubmitting}
        onConfirmSkip={() => setConfirmingSkip(true)}
        onSkip={onSkip}
        onCancelSkip={() => setConfirmingSkip(false)}
        onSubmit={() => onAdvance(loans)}
      />
    </div>
  );
}
