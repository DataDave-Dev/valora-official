"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/finance/client/format";
import type {
  BudgetDraft,
  BudgetGoalsDraft,
  SavingsGoalDraft,
} from "@/lib/finance/domain/wizard";
import { BUDGET_SCOPE_LABELS, type BudgetScope } from "../wizard-constants";
import { Field, FieldGroup, Select, TextInput } from "../components/field";
import { StepFooter } from "../components/step-footer";
import { StepHeader, DetailsToggle } from "../components/step-header";
import { EmptyState } from "../components/empty-state";

export type StepBudgetGoalsProps = {
  initial: BudgetGoalsDraft | undefined;
  baseCurrency: string | null;
  fieldErrors: ReadonlyArray<{ field: string; message: string }>;
  onAdvance: (payload: BudgetGoalsDraft) => void;
  onSkip: () => void;
  isSubmitting: boolean;
};

const EMPTY_GOAL: SavingsGoalDraft = {
  name: "",
  targetAmount: 0,
  currency: "USD",
};

const CURRENCY_OPTIONS = ["MXN", "USD", "EUR", "ARS", "COP", "CLP", "PEN", "BRL", "UYU"];

function uniqueId(): string {
  return `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function StepBudgetGoals({
  initial,
  baseCurrency,
  fieldErrors,
  onAdvance,
  onSkip,
  isSubmitting,
}: StepBudgetGoalsProps) {
  const [scope, setScope] = useState<BudgetScope>(
    initial?.budget?.scope ?? "global",
  );
  const [monthlyTotal, setMonthlyTotal] = useState<number | "">(
    initial?.budget?.monthlyTotal ?? "",
  );
  const [currency, setCurrency] = useState<string>(
    initial?.budget?.currency ?? baseCurrency ?? "USD",
  );
  const [goals, setGoals] = useState<SavingsGoalDraft[]>(initial?.goals ?? []);
  const [confirmingSkip, setConfirmingSkip] = useState(false);
  const [showBudgetDetails, setShowBudgetDetails] = useState(
    Boolean(initial?.budget),
  );

  function fieldError(prefix: string, field: string): string | null {
    const match = fieldErrors.find((f) => f.field === `${prefix}.${field}`);
    return match?.message ?? null;
  }

  function handleAddGoal(): void {
    setGoals((prev) => [
      ...prev,
      { ...EMPTY_GOAL, id: uniqueId(), currency: baseCurrency ?? "USD" },
    ]);
  }

  function handleUpdateGoal(id: string, patch: Partial<SavingsGoalDraft>): void {
    setGoals((prev) => prev.map((g) => (g.id === id ? { ...g, ...patch } : g)));
  }

  function handleRemoveGoal(id: string): void {
    setGoals((prev) => prev.filter((g) => g.id !== id));
  }

  function handleSubmit(): void {
    const budget: BudgetDraft = {
      scope,
      monthlyTotal: monthlyTotal === "" ? null : Number(monthlyTotal),
      currency,
      categoryAmounts: [],
    };
    onAdvance({ budget, goals });
  }

  return (
    <div className="space-y-6">
      <StepHeader
        title="Presupuesto y metas"
        description="Define un limite mensual y registra metas de ahorro. Todo es opcional y editable mas tarde."
      />

      <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
        <header className="flex items-start justify-between gap-3">
          <div>
            <h4 className="text-sm font-semibold text-foreground">Presupuesto</h4>
            <p className="text-xs text-muted-foreground">
              Elige como quieres definir tu limite.
            </p>
          </div>
          <DetailsToggle
            open={showBudgetDetails}
            onToggle={() => setShowBudgetDetails(!showBudgetDetails)}
            openLabel="Ocultar configuracion"
            closedLabel="Configurar"
          />
        </header>

        {showBudgetDetails && (
          <div className="mt-5 border-t border-border pt-5">
            <FieldGroup>
              <Field label="Tipo de presupuesto" required error={fieldError("budget", "scope") ?? undefined}>
                <Select
                  value={scope}
                  onChange={(e) => setScope(e.target.value as BudgetScope)}
                  invalid={!!fieldError("budget", "scope")}
                >
                  {(Object.keys(BUDGET_SCOPE_LABELS) as BudgetScope[]).map((k) => (
                    <option key={k} value={k}>
                      {BUDGET_SCOPE_LABELS[k]}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="Moneda" required error={fieldError("budget", "currency") ?? undefined}>
                <Select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value.toUpperCase())}
                  invalid={!!fieldError("budget", "currency")}
                >
                  {CURRENCY_OPTIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              </Field>

              {(scope === "global" || scope === "both") && (
                <Field
                  label="Monto mensual"
                  required
                  className="sm:col-span-2"
                  hint={
                    typeof monthlyTotal === "number" && monthlyTotal > 0
                      ? formatMoney(monthlyTotal, currency)
                      : "Cuanto planeas gastar al mes"
                  }
                >
                  <TextInput
                    type="number"
                    inputMode="decimal"
                    value={monthlyTotal === "" ? "" : monthlyTotal}
                    onChange={(e) =>
                      setMonthlyTotal(
                        e.target.value === "" ? "" : Number(e.target.value),
                      )
                    }
                    placeholder="0.00"
                    prefix={currency}
                  />
                </Field>
              )}
            </FieldGroup>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
        <header className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h4 className="text-sm font-semibold text-foreground">Metas de ahorro</h4>
            <p className="text-xs text-muted-foreground">
              Nombre y monto objetivo son obligatorios.
            </p>
          </div>
          {goals.length > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAddGoal}
              disabled={isSubmitting}
            >
              <Plus className="size-3.5" aria-hidden="true" />
              Agregar
            </Button>
          )}
        </header>

        {goals.length === 0 ? (
          <EmptyState
            title="Sin metas registradas"
            description="Define una meta para motivarte: vacaciones, enganche, fondo de emergencia."
            action={
              <Button
                type="button"
                variant="outline"
                onClick={handleAddGoal}
                disabled={isSubmitting}
              >
                <Plus className="size-3.5" aria-hidden="true" />
                Agregar primera meta
              </Button>
            }
          />
        ) : (
          <ul className="space-y-4">
            {goals.map((goal, index) => (
              <li
                key={goal.id}
                className="rounded-lg border border-border bg-background/40 p-4"
              >
                <header className="mb-4 flex items-start justify-between gap-3">
                  <p className="text-sm font-semibold text-foreground">
                    Meta {index + 1}
                  </p>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => handleRemoveGoal(goal.id!)}
                    aria-label="Eliminar meta"
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  </Button>
                </header>

                <FieldGroup>
                  <Field
                    label="Nombre"
                    required
                    error={fieldError(`goals[${index}]`, "name") ?? undefined}
                  >
                    <TextInput
                      value={goal.name}
                      onChange={(e) =>
                        handleUpdateGoal(goal.id!, { name: e.target.value })
                      }
                      placeholder="Ej. Vacaciones"
                      invalid={!!fieldError(`goals[${index}]`, "name")}
                    />
                  </Field>

                  <Field
                    label="Monto objetivo"
                    required
                    hint={goal.targetAmount > 0 ? formatMoney(goal.targetAmount, goal.currency) : "Cuanto quieres acumular"}
                    error={fieldError(`goals[${index}]`, "targetAmount") ?? undefined}
                  >
                    <TextInput
                      type="number"
                      inputMode="decimal"
                      value={goal.targetAmount || ""}
                      onChange={(e) =>
                        handleUpdateGoal(goal.id!, {
                          targetAmount:
                            e.target.value === "" ? 0 : Number(e.target.value),
                        })
                      }
                      prefix={goal.currency}
                      invalid={!!fieldError(`goals[${index}]`, "targetAmount")}
                    />
                  </Field>

                  <Field label="Moneda" required>
                    <Select
                      value={goal.currency}
                      onChange={(e) =>
                        handleUpdateGoal(goal.id!, {
                          currency: e.target.value.toUpperCase(),
                        })
                      }
                    >
                      {CURRENCY_OPTIONS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </Select>
                  </Field>

                  <Field label="Aporte inicial" optional hint="Si ya tienes algo separado">
                    <TextInput
                      type="number"
                      inputMode="decimal"
                      value={goal.initialContribution ?? ""}
                      onChange={(e) =>
                        handleUpdateGoal(goal.id!, {
                          initialContribution:
                            e.target.value === "" ? null : Number(e.target.value),
                        })
                      }
                      prefix={goal.currency}
                    />
                  </Field>

                  <Field label="Notas" optional className="sm:col-span-2">
                    <TextInput
                      value={goal.notes ?? ""}
                      onChange={(e) =>
                        handleUpdateGoal(goal.id!, { notes: e.target.value || null })
                      }
                    />
                  </Field>
                </FieldGroup>
              </li>
            ))}
          </ul>
        )}
      </section>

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
