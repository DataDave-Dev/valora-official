"use client";

import { ChevronLeft, ChevronRight, Loader2, Pencil, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/finance/client/format";
import { resolveEntityCurrency } from "@/lib/finance/domain/currency";
import type { WizardState, WizardStep } from "@/lib/finance/domain/wizard";

export type StepSummaryProps = {
  state: WizardState;
  baseCurrency: string | null;
  onJumpTo: (step: WizardStep) => void;
  onBack: () => void;
  onConfirm: () => void;
  onSkipAll: () => void;
  confirmingSkip: boolean;
  setConfirmingSkip: (v: boolean) => void;
  confirmingFinish: boolean;
  setConfirmingFinish: (v: boolean) => void;
  isSubmitting: boolean;
};

export function StepSummary({
  state,
  baseCurrency,
  onJumpTo,
  onBack,
  onConfirm,
  onSkipAll,
  confirmingSkip,
  setConfirmingSkip,
  confirmingFinish,
  setConfirmingFinish,
  isSubmitting,
}: StepSummaryProps) {
  const cc = state.draft.countryCurrency;
  const banks = state.draft.bankAccounts?.accounts ?? [];
  const loans = state.draft.loans?.loans ?? [];
  const investments = state.draft.investments?.investments ?? [];
  const budget = state.draft.budgetGoals?.budget;
  const goals = state.draft.budgetGoals?.goals ?? [];

  const totals = {
    accounts: banks.reduce(
      (acc, a) => {
        const r = resolveEntityCurrency({
          entityCurrency: a.currency,
          baseCurrency,
        });
        acc[a.currency] = (acc[a.currency] ?? 0) + (a.currentBalance ?? a.initialBalance ?? 0);
        void r;
        return acc;
      },
      {} as Record<string, number>,
    ),
    loans: loans.reduce(
      (acc, l) => {
        acc[l.currency] = (acc[l.currency] ?? 0) + l.outstandingBalance;
        return acc;
      },
      {} as Record<string, number>,
    ),
    investments: investments.reduce(
      (acc, i) => {
        acc[i.currency] = (acc[i.currency] ?? 0) + i.currentValue;
        return acc;
      },
      {} as Record<string, number>,
    ),
  };

  return (
    <div className="space-y-6">
      <header className="space-y-1.5">
        <h3 className="text-base font-semibold text-foreground">Resumen final</h3>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Revisa lo que dejaste configurado. Puedes volver a cualquier paso
          para editar antes de cerrar.
        </p>
      </header>

      <div className="space-y-3">
        <SummaryCard
          stepId="country_currency"
          title="Pais y moneda"
          onEdit={onJumpTo}
          items={
            cc
              ? [
                  { label: "Pais", value: cc.country },
                  { label: "Moneda base", value: cc.currency },
                ]
              : [{ label: "Sin definir", value: "Se te pedira al usar reportes" }]
          }
        />

        <SummaryCard
          stepId="catalog"
          title="Catalogo"
          onEdit={onJumpTo}
          items={[
            {
              label: "Cambios registrados",
              value: state.draft.catalog
                ? `${state.draft.catalog.customizations.length} en categorias, ${state.draft.catalog.subcategoryChanges.length} en subcategorias`
                : "Catalogo maestro sin modificar",
            },
          ]}
        />

        <SummaryCard
          stepId="bank_accounts"
          title="Cuentas bancarias"
          onEdit={onJumpTo}
          items={
            banks.length === 0
              ? [{ label: "Sin cuentas", value: "—" }]
              : banks.map((a, i) => ({
                  label: `${i + 1}. ${a.name || "Sin nombre"}`,
                  value: `${a.institution || "Sin institucion"} · ${formatMoney(
                    a.currentBalance ?? a.initialBalance ?? 0,
                    a.currency,
                  )}`,
                }))
          }
          footer={
            Object.keys(totals.accounts).length > 0 ? (
              <dl className="mt-3 space-y-1 border-t border-border pt-3 text-xs">
                {Object.entries(totals.accounts).map(([cur, amount]) => (
                  <div key={cur} className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">
                      Saldo total ({cur})
                    </dt>
                    <dd className="font-medium text-foreground">
                      {formatMoney(amount, cur)}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : null
          }
        />

        <SummaryCard
          stepId="loans"
          title="Prestamos"
          onEdit={onJumpTo}
          items={
            loans.length === 0
              ? [{ label: "Sin prestamos", value: "—" }]
              : loans.map((l, i) => ({
                  label: `${i + 1}. ${l.name || "Sin nombre"}`,
                  value: `${l.lender || "Sin acreedor"} · ${formatMoney(
                    l.outstandingBalance,
                    l.currency,
                  )}`,
                }))
          }
          footer={
            Object.keys(totals.loans).length > 0 ? (
              <dl className="mt-3 space-y-1 border-t border-border pt-3 text-xs">
                {Object.entries(totals.loans).map(([cur, amount]) => (
                  <div key={cur} className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">
                      Deuda total ({cur})
                    </dt>
                    <dd className="font-medium text-foreground">
                      {formatMoney(amount, cur)}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : null
          }
        />

        <SummaryCard
          stepId="investments"
          title="Inversiones"
          onEdit={onJumpTo}
          items={
            investments.length === 0
              ? [{ label: "Sin inversiones", value: "—" }]
              : investments.map((inv, i) => ({
                  label: `${i + 1}. ${inv.name || "Sin nombre"}`,
                  value: `${inv.investmentType || "Sin tipo"} · ${formatMoney(
                    inv.currentValue,
                    inv.currency,
                  )}`,
                }))
          }
          footer={
            Object.keys(totals.investments).length > 0 ? (
              <dl className="mt-3 space-y-1 border-t border-border pt-3 text-xs">
                {Object.entries(totals.investments).map(([cur, amount]) => (
                  <div key={cur} className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">
                      Valor total ({cur})
                    </dt>
                    <dd className="font-medium text-foreground">
                      {formatMoney(amount, cur)}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : null
          }
        />

        <SummaryCard
          stepId="budget_goals"
          title="Presupuesto y metas"
          onEdit={onJumpTo}
          items={[
            {
              label: "Presupuesto",
              value: budget
                ? `${budget.scope} · ${
                    budget.monthlyTotal != null
                      ? formatMoney(budget.monthlyTotal, budget.currency)
                      : "Monto no definido"
                  }`
                : "Sin presupuesto",
            },
            {
              label: "Metas",
              value:
                goals.length === 0
                  ? "Sin metas"
                  : `${goals.length} meta${goals.length === 1 ? "" : "s"}`,
            },
          ]}
        />
      </div>

      <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
        <Button
          type="button"
          variant="ghost"
          onClick={onBack}
          disabled={isSubmitting}
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
          Volver
        </Button>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          {confirmingSkip ? (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2">
              <span className="text-sm text-foreground">
                Salir sin guardar nada nuevo?
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onSkipAll}
                disabled={isSubmitting}
              >
                Si, salir
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setConfirmingSkip(false)}
                disabled={isSubmitting}
              >
                Cancelar
              </Button>
            </div>
          ) : (
            <Button
              type="button"
              variant="ghost"
              onClick={() => setConfirmingSkip(true)}
              disabled={isSubmitting}
            >
              <X className="size-4" aria-hidden="true" />
              Salir sin finalizar
            </Button>
          )}

          {confirmingFinish ? (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2">
              <span className="text-sm text-foreground">Confirmar y cerrar?</span>
              <Button
                type="button"
                size="sm"
                onClick={onConfirm}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="animate-spin" aria-hidden="true" />
                    Cerrando...
                  </>
                ) : (
                  "Si, finalizar"
                )}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setConfirmingFinish(false)}
                disabled={isSubmitting}
              >
                Cancelar
              </Button>
            </div>
          ) : (
            <Button
              type="button"
              onClick={() => setConfirmingFinish(true)}
              disabled={isSubmitting}
            >
              Finalizar wizard
              <ChevronRight className="size-4" aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function SummaryCard({
  stepId,
  title,
  items,
  onEdit,
  footer,
}: {
  stepId: WizardStep;
  title: string;
  items: ReadonlyArray<{ label: string; value: string }>;
  onEdit: (step: WizardStep) => void;
  footer?: React.ReactNode;
}) {
  return (
    <article className="rounded-xl border border-border bg-card p-4 shadow-sm">
      <header className="mb-3 flex items-center justify-between gap-3">
        <h4 className="text-sm font-semibold text-foreground">{title}</h4>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => onEdit(stepId)}
        >
          <Pencil className="size-3.5" aria-hidden="true" />
          Editar
        </Button>
      </header>
      <dl className="space-y-1.5 text-sm">
        {items.map((item, i) => (
          <div
            key={`${item.label}-${i}`}
            className="flex items-baseline justify-between gap-3"
          >
            <dt className="text-muted-foreground">{item.label}</dt>
            <dd className="text-right font-medium text-foreground">
              {item.value}
            </dd>
          </div>
        ))}
      </dl>
      {footer}
    </article>
  );
}
