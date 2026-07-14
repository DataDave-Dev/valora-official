"use client";

import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import type {
  InvestmentDraft,
  LoanDraft,
  WizardDraft,
  WizardState,
  WizardStep,
} from "@/lib/finance/domain/wizard";
import { StepCountryCurrency } from "./steps/step-country-currency";
import { StepCatalog } from "./steps/step-catalog";
import { StepBankAccounts } from "./steps/step-bank-accounts";
import { StepLoans } from "./steps/step-loans";
import { StepInvestments } from "./steps/step-investments";
import { StepBudgetGoals } from "./steps/step-budget-goals";
import { StepSummary } from "./steps/step-summary";

export type FinancialWizardProps = {
  initialState: WizardState;
  baseCurrency: string | null;
};

const STEPS: { id: WizardStep; label: string }[] = [
  { id: "country_currency", label: "Pais y moneda" },
  { id: "catalog", label: "Catalogo" },
  { id: "bank_accounts", label: "Cuentas" },
  { id: "loans", label: "Prestamos" },
  { id: "investments", label: "Inversiones" },
  { id: "budget_goals", label: "Presupuesto y metas" },
  { id: "summary", label: "Resumen" },
];

const DRAFT_STORAGE_KEY = "valora:wizard:draft";

type WizardResponse = {
  ok: boolean;
  state?: WizardState;
  error?: { kind: string; message: string; fields?: Array<{ field: string; message: string }> };
};

export function FinancialWizard({ initialState, baseCurrency }: FinancialWizardProps) {
  const router = useRouter();
  const [state, setState] = useState<WizardState>(initialState);
  const [step, setStep] = useState<WizardStep>(initialState.currentStep);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Array<{ field: string; message: string }>>([]);
  const [isPending, startTransition] = useTransition();
  const [confirmingSkip, setConfirmingSkip] = useState(false);
  const [confirmingFinish, setConfirmingFinish] = useState(false);

  const currentIndex = useMemo(
    () => STEPS.findIndex((s) => s.id === step),
    [step],
  );

  useEffect(() => {
    try {
      const stored = typeof window !== "undefined" ? window.sessionStorage.getItem(DRAFT_STORAGE_KEY) : null;
      if (stored) {
        const parsed = JSON.parse(stored) as { step?: WizardStep; ts?: number };
        if (parsed.ts && Date.now() - parsed.ts < 1000 * 60 * 60 * 24) {
          // keep server-authoritative currentStep; only restore sub-step intent if needed
          void parsed.step;
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const callSave = useCallback(
    async (params: {
      step: WizardStep;
      draft: WizardDraft;
      markCompleted: boolean;
      navigateTo?: WizardStep;
    }): Promise<WizardResponse> => {
      const res = await fetch("/api/finance/wizard/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params),
      });
      return (await res.json()) as WizardResponse;
    },
    [],
  );

  const handleAdvance = useCallback(
    async (draft: WizardDraft) => {
      setError(null);
      setFieldErrors([]);
      const next = nextStepOf(step);
      startTransition(async () => {
        const result = await callSave({
          step,
          draft,
          markCompleted: true,
          navigateTo: next ?? step,
        });
        if (!result.ok || !result.state) {
          setError(result.error?.message ?? "No pudimos guardar el paso");
          setFieldErrors(result.error?.fields ?? []);
          return;
        }
        setState(result.state);
        if (next) setStep(next);
        try {
          window.sessionStorage.setItem(
            DRAFT_STORAGE_KEY,
            JSON.stringify({ step: next ?? step, ts: Date.now() }),
          );
        } catch {
          // ignore
        }
      });
    },
    [callSave, step],
  );

  const handleBack = useCallback(() => {
    setError(null);
    const prev = previousStepOf(step);
    if (prev) setStep(prev);
  }, [step]);

  const handleSkipBlock = useCallback(
    async (currentDraft: WizardDraft) => {
      setError(null);
      const next = nextStepOf(step);
      startTransition(async () => {
        const result = await callSave({
          step,
          draft: currentDraft,
          markCompleted: false,
          navigateTo: next ?? step,
        });
        if (!result.ok || !result.state) {
          setError(result.error?.message ?? "No pudimos saltar el paso");
          setFieldErrors(result.error?.fields ?? []);
          return;
        }
        setState(result.state);
        if (next) setStep(next);
      });
    },
    [callSave, step],
  );

  const handleJumpTo = useCallback(
    (target: WizardStep) => {
      setError(null);
      setStep(target);
    },
    [],
  );

  const handleSkipAll = useCallback(async () => {
    setError(null);
    setConfirmingSkip(false);
    startTransition(async () => {
      const res = await fetch("/api/finance/wizard/skip", { method: "POST" });
      const json = (await res.json()) as WizardResponse;
      if (!json.ok || !json.state) {
        setError(json.error?.message ?? "No pudimos cerrar el wizard");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    });
  }, [router]);

  const handleFinish = useCallback(async () => {
    setError(null);
    setConfirmingFinish(false);
    startTransition(async () => {
      const res = await fetch("/api/finance/wizard/complete", { method: "POST" });
      const json = (await res.json()) as WizardResponse;
      if (!json.ok || !json.state) {
        setError(json.error?.message ?? "No pudimos finalizar el wizard");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    });
  }, [router]);

  const handleDraftSave = useCallback(
    async (draft: WizardDraft) => {
      setError(null);
      setFieldErrors([]);
      const result = await callSave({ step, draft, markCompleted: false });
      if (!result.ok || !result.state) {
        setError(result.error?.message ?? "No pudimos guardar el borrador");
        setFieldErrors(result.error?.fields ?? []);
        return false;
      }
      setState(result.state);
      return true;
    },
    [callSave, step],
  );

  const completedSet = useMemo(() => new Set(state.completedSteps), [state.completedSteps]);

  return (
    <main className="min-h-dvh bg-background px-4 py-10 sm:px-6 sm:py-14">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-8">
        <header className="space-y-2 text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            Configuracion inicial
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Arma tu base financiera
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Cada bloque es opcional. Puedes volver, saltar o editar mas tarde.
          </p>
        </header>

        <StepIndicator
          currentIndex={currentIndex}
          completed={completedSet}
          onJumpTo={(target) => {
            if (target === step) return;
            setError(null);
            setStep(target);
          }}
        />

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            <AlertCircle className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-medium">{error}</p>
              {fieldErrors.length > 0 && (
                <ul className="list-disc space-y-0.5 pl-4 text-xs">
                  {fieldErrors.slice(0, 3).map((f, i) => (
                    <li key={i}>
                      <span className="font-medium">{f.field}:</span> {f.message}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        <section className="flex min-h-[28rem] flex-col rounded-xl border border-border bg-card p-6 shadow-sm sm:p-8">
          <div
            role="region"
            aria-live="polite"
            aria-busy={isPending}
            className={cn("flex-1 transition-opacity", isPending && "pointer-events-none opacity-60")}
          >
            {step === "country_currency" && (
              <StepCountryCurrency
                initial={state.draft.countryCurrency ?? null}
                fieldErrors={fieldErrors}
                onAdvance={(payload) =>
                  handleAdvance({ countryCurrency: payload })
                }
                onSkip={() => handleSkipBlock({})}
                isSubmitting={isPending}
              />
            )}
            {step === "catalog" && (
              <StepCatalog
                initial={state.draft.catalog}
                onAdvance={handleAdvance}
                onSaveDraft={handleDraftSave}
                onSkip={() => handleSkipBlock({})}
                isSubmitting={isPending}
              />
            )}
            {step === "bank_accounts" && (
              <StepBankAccounts
                initial={state.draft.bankAccounts}
                baseCurrency={baseCurrency}
                fieldErrors={fieldErrors}
                onAdvance={(accounts) => handleAdvance({ bankAccounts: { accounts } })}
                onSkip={() => handleSkipBlock({})}
                isSubmitting={isPending}
              />
            )}
            {step === "loans" && (
              <StepLoans
                initial={state.draft.loans}
                baseCurrency={baseCurrency}
                fieldErrors={fieldErrors}
                onAdvance={(loans: LoanDraft[]) => handleAdvance({ loans: { loans } })}
                onSkip={() => handleSkipBlock({})}
                isSubmitting={isPending}
              />
            )}
            {step === "investments" && (
              <StepInvestments
                initial={state.draft.investments}
                baseCurrency={baseCurrency}
                fieldErrors={fieldErrors}
                onAdvance={(investments: InvestmentDraft[]) =>
                  handleAdvance({ investments: { investments } })
                }
                onSkip={() => handleSkipBlock({})}
                isSubmitting={isPending}
              />
            )}
            {step === "budget_goals" && (
              <StepBudgetGoals
                initial={state.draft.budgetGoals}
                baseCurrency={baseCurrency}
                fieldErrors={fieldErrors}
                onAdvance={(payload) => handleAdvance({ budgetGoals: payload })}
                onSkip={() => handleSkipBlock({})}
                isSubmitting={isPending}
              />
            )}
            {step === "summary" && (
              <StepSummary
                state={state}
                baseCurrency={baseCurrency}
                onJumpTo={handleJumpTo}
                onBack={handleBack}
                onConfirm={handleFinish}
                onSkipAll={handleSkipAll}
                confirmingSkip={confirmingSkip}
                setConfirmingSkip={setConfirmingSkip}
                confirmingFinish={confirmingFinish}
                setConfirmingFinish={setConfirmingFinish}
                isSubmitting={isPending}
              />
            )}
          </div>

          {baseCurrency && (
            <p className="mt-6 border-t border-border pt-4 text-right text-xs text-muted-foreground">
              Moneda base:{" "}
              <span className="font-medium text-foreground">
                {baseCurrency}
              </span>
            </p>
          )}
        </section>
      </div>
    </main>
  );
}

function nextStepOf(step: WizardStep): WizardStep | null {
  const i = STEPS.findIndex((s) => s.id === step);
  return STEPS[i + 1]?.id ?? null;
}

function previousStepOf(step: WizardStep): WizardStep | null {
  const i = STEPS.findIndex((s) => s.id === step);
  return i > 0 ? STEPS[i - 1]?.id ?? null : null;
}

function StepIndicator({
  currentIndex,
  completed,
  onJumpTo,
}: {
  currentIndex: number;
  completed: Set<WizardStep>;
  onJumpTo: (step: WizardStep) => void;
}) {
  return (
    <ol
      className="flex items-start"
      aria-label="Progreso del wizard"
    >
      {STEPS.map((s, idx) => {
        const isCurrent = idx === currentIndex;
        const isCompleted = completed.has(s.id);
        const isPast = idx < currentIndex;
        const canJump = (isPast || isCompleted) && !isCurrent;
        const isLast = idx === STEPS.length - 1;
        const lineActive = isPast || isCompleted;
        return (
          <li
            key={s.id}
            className="flex flex-1 items-start last:flex-none"
            aria-current={isCurrent ? "step" : undefined}
          >
            <div className="flex w-8 shrink-0 flex-col items-center gap-1.5">
              <button
                type="button"
                onClick={() => canJump && onJumpTo(s.id)}
                disabled={!canJump}
                aria-current={isCurrent ? "step" : undefined}
                aria-label={`${s.label}${isCurrent ? " (paso actual)" : isCompleted ? " (completado)" : ""}`}
                className={cn(
                  "relative flex size-8 items-center justify-center rounded-full text-xs font-semibold transition-colors",
                  isCurrent && isCompleted && "bg-primary text-primary-foreground ring-4 ring-primary/20",
                  isCurrent && !isCompleted && "bg-primary text-primary-foreground ring-4 ring-primary/20",
                  isCompleted && !isCurrent && "bg-primary text-primary-foreground",
                  isPast && !isCompleted && "bg-muted text-muted-foreground border-2 border-primary/40",
                  !isCurrent && !isCompleted && !isPast && "bg-muted text-muted-foreground border-2 border-border",
                  canJump && "hover:opacity-90 cursor-pointer",
                  !canJump && "cursor-default",
                )}
              >
                {isCompleted ? <Check className="size-4" /> : idx + 1}
              </button>
              <span
                className={cn(
                  "hidden text-center text-[0.65rem] font-medium uppercase tracking-wider sm:block max-w-[5rem]",
                  isCurrent ? "text-foreground" : "text-muted-foreground",
                )}
              >
                {s.label}
              </span>
            </div>
            {!isLast && (
              <div
                aria-hidden="true"
                className={cn(
                  "mt-4 h-0.5 flex-1 transition-colors",
                  lineActive ? "bg-primary" : "bg-border",
                )}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}
