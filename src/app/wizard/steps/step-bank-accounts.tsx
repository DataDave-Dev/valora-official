"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/finance/client/format";
import type { BankAccountDraft, BankAccountsDraft } from "@/lib/finance/domain/wizard";
import { COUNTRY_OPTIONS } from "@/lib/finance/domain/countries";
import {
  ACCOUNT_TYPE_DESCRIPTIONS,
  ACCOUNT_TYPE_LABELS,
  type AccountType,
} from "../wizard-constants";
import { Field, FieldGroup, Select, TextInput } from "../components/field";
import { StepFooter } from "../components/step-footer";
import { StepHeader, DetailsToggle } from "../components/step-header";
import { EmptyState } from "../components/empty-state";

export type StepBankAccountsProps = {
  initial: BankAccountsDraft | undefined;
  baseCurrency: string | null;
  fieldErrors: ReadonlyArray<{ field: string; message: string }>;
  onAdvance: (accounts: BankAccountDraft[]) => void;
  onSkip: () => void;
  isSubmitting: boolean;
};

const EMPTY_ACCOUNT: BankAccountDraft = {
  type: "debit",
  name: "",
  institution: "",
  currency: "USD",
};

function uniqueId(): string {
  return `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function StepBankAccounts({
  initial,
  baseCurrency,
  fieldErrors,
  onAdvance,
  onSkip,
  isSubmitting,
}: StepBankAccountsProps) {
  const [accounts, setAccounts] = useState<BankAccountDraft[]>(
    initial?.accounts ?? [],
  );
  const [confirmingSkip, setConfirmingSkip] = useState(false);
  const [showOptional, setShowOptional] = useState<Record<string, boolean>>({});

  function handleAdd(): void {
    const next: BankAccountDraft = { ...EMPTY_ACCOUNT, currency: baseCurrency ?? "USD" };
    setAccounts((prev) => [...prev, { ...next, id: uniqueId() }]);
  }

  function handleUpdate(id: string, patch: Partial<BankAccountDraft>): void {
    setAccounts((prev) =>
      prev.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    );
  }

  function handleRemove(id: string): void {
    setAccounts((prev) => prev.filter((a) => a.id !== id));
  }

  function fieldError(prefix: string, field: string): string | null {
    const match = fieldErrors.find((f) => f.field === `${prefix}.${field}`);
    return match?.message ?? null;
  }

  function handleSubmit(): void {
    onAdvance(accounts);
  }

  return (
    <div className="space-y-6">
      <StepHeader
        title="Cuentas bancarias"
        description="Captura tus cuentas una por una. Lo minimo es tipo, nombre, institucion y moneda. Las cuentas de credito piden limite, dia de corte y dia limite de pago."
      />

      {accounts.length === 0 ? (
        <EmptyState
          title="Aun no tienes cuentas"
          description="Agrega al menos una para empezar a registrar saldos y movimientos."
          action={
            <Button type="button" variant="outline" onClick={handleAdd} disabled={isSubmitting}>
              <Plus className="size-3.5" aria-hidden="true" />
              Agregar primera cuenta
            </Button>
          }
        />
      ) : (
        <ul className="space-y-4">
          {accounts.map((account, index) => {
            const isCredit = account.type === "credit";
            const optionalOpen = !!showOptional[account.id ?? ""];
            return (
              <li
                key={account.id}
                className="rounded-xl border border-border bg-card p-5 shadow-sm"
              >
                <header className="mb-5 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      Cuenta {index + 1}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {ACCOUNT_TYPE_DESCRIPTIONS[account.type as AccountType]}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => handleRemove(account.id!)}
                    aria-label="Eliminar cuenta"
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  </Button>
                </header>

                <FieldGroup>
                  <Field label="Tipo" required>
                    <Select
                      value={account.type}
                      onChange={(e) =>
                        handleUpdate(account.id!, {
                          type: e.target.value as AccountType,
                        })
                      }
                    >
                      {(Object.keys(ACCOUNT_TYPE_LABELS) as AccountType[]).map((t) => (
                        <option key={t} value={t}>
                          {ACCOUNT_TYPE_LABELS[t]}
                        </option>
                      ))}
                    </Select>
                  </Field>

                  <Field
                    label="Moneda"
                    required
                    error={fieldError(`accounts[${index}]`, "currency") ?? undefined}
                  >
                    <Select
                      value={account.currency}
                      onChange={(e) =>
                        handleUpdate(account.id!, {
                          currency: e.target.value.toUpperCase(),
                        })
                      }
                      invalid={!!fieldError(`accounts[${index}]`, "currency")}
                    >
                      {COUNTRY_OPTIONS.map((c) => (
                        <option key={c.currency} value={c.currency}>
                          {c.currency} - {c.currencyName}
                        </option>
                      ))}
                    </Select>
                  </Field>

                  <Field
                    label="Nombre"
                    required
                    hint="Como la reconoces en tu dia a dia"
                    error={fieldError(`accounts[${index}]`, "name") ?? undefined}
                  >
                    <TextInput
                      value={account.name}
                      onChange={(e) =>
                        handleUpdate(account.id!, { name: e.target.value })
                      }
                      placeholder="Ej. Nomina"
                      invalid={!!fieldError(`accounts[${index}]`, "name")}
                    />
                  </Field>

                  <Field
                    label="Institucion"
                    required
                    hint="Banco o entidad financiera"
                    error={fieldError(`accounts[${index}]`, "institution") ?? undefined}
                  >
                    <TextInput
                      value={account.institution}
                      onChange={(e) =>
                        handleUpdate(account.id!, { institution: e.target.value })
                      }
                      placeholder="Ej. BBVA"
                      invalid={!!fieldError(`accounts[${index}]`, "institution")}
                    />
                  </Field>

                  {isCredit && (
                    <>
                      <Field
                        label="Limite de credito"
                        required
                        hint="Monto maximo de la linea"
                      >
                        <TextInput
                          type="number"
                          inputMode="decimal"
                          value={account.creditLimit ?? ""}
                          onChange={(e) =>
                            handleUpdate(account.id!, {
                              creditLimit:
                                e.target.value === "" ? null : Number(e.target.value),
                            })
                          }
                          prefix={account.currency}
                        />
                      </Field>

                      <Field label="Dia de corte" required>
                        <TextInput
                          type="number"
                          min={1}
                          max={31}
                          value={account.statementClosingDay ?? ""}
                          onChange={(e) =>
                            handleUpdate(account.id!, {
                              statementClosingDay:
                                e.target.value === "" ? null : Number(e.target.value),
                            })
                          }
                        />
                      </Field>

                      <Field
                        label="Dia limite de pago"
                        required
                        className="sm:col-span-2"
                      >
                        <TextInput
                          type="number"
                          min={1}
                          max={31}
                          value={account.paymentDueDay ?? ""}
                          onChange={(e) =>
                            handleUpdate(account.id!, {
                              paymentDueDay:
                                e.target.value === "" ? null : Number(e.target.value),
                            })
                          }
                        />
                      </Field>
                    </>
                  )}
                </FieldGroup>

                <div className="mt-5 border-t border-border pt-3">
                  <DetailsToggle
                    open={optionalOpen}
                    onToggle={() =>
                      setShowOptional((prev) => ({
                        ...prev,
                        [account.id!]: !optionalOpen,
                      }))
                    }
                  />
                </div>

                {optionalOpen && (
                  <div className="mt-4">
                    <FieldGroup>
                      <Field label="Alias" optional>
                        <TextInput
                          value={account.alias ?? ""}
                          onChange={(e) =>
                            handleUpdate(account.id!, {
                              alias: e.target.value || null,
                            })
                          }
                          placeholder="Mi tarjeta principal"
                        />
                      </Field>

                      <Field label="Ultimos 4 digitos" optional>
                        <TextInput
                          inputMode="numeric"
                          pattern="\\d{0,4}"
                          maxLength={4}
                          value={account.lastFourDigits ?? ""}
                          onChange={(e) =>
                            handleUpdate(account.id!, {
                              lastFourDigits: e.target.value.replace(/\D/g, "").slice(0, 4) || null,
                            })
                          }
                        />
                      </Field>

                      <Field
                        label="Saldo inicial"
                        optional
                        hint={account.initialBalance != null ? formatMoney(account.initialBalance, account.currency) : undefined}
                      >
                        <TextInput
                          type="number"
                          inputMode="decimal"
                          value={account.initialBalance ?? ""}
                          onChange={(e) =>
                            handleUpdate(account.id!, {
                              initialBalance:
                                e.target.value === "" ? null : Number(e.target.value),
                            })
                          }
                          prefix={account.currency}
                        />
                      </Field>

                      <Field
                        label="Saldo actual"
                        optional
                        hint={account.currentBalance != null ? formatMoney(account.currentBalance, account.currency) : undefined}
                      >
                        <TextInput
                          type="number"
                          inputMode="decimal"
                          value={account.currentBalance ?? ""}
                          onChange={(e) =>
                            handleUpdate(account.id!, {
                              currentBalance:
                                e.target.value === "" ? null : Number(e.target.value),
                            })
                          }
                          prefix={account.currency}
                        />
                      </Field>

                      {!isCredit && (
                        <Field label="Notas" optional className="sm:col-span-2">
                          <TextInput
                            value={account.notes ?? ""}
                            onChange={(e) =>
                              handleUpdate(account.id!, {
                                notes: e.target.value || null,
                              })
                            }
                            placeholder="Detalles adicionales"
                          />
                        </Field>
                      )}
                    </FieldGroup>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {accounts.length > 0 && (
        <Button
          type="button"
          variant="outline"
          onClick={handleAdd}
          disabled={isSubmitting}
        >
          <Plus className="size-3.5" aria-hidden="true" />
          Agregar otra cuenta
        </Button>
      )}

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
