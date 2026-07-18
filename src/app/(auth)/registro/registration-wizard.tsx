"use client";

import { useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthState, type AuthState } from "@/lib/auth/client/states";
import { Step1Auth } from "./step-1-auth";
import { Step2Preferences } from "./step-2-preferences";

type WizardStep = "auth" | "preferences";

const STEPS: { id: WizardStep; label: string; hint: string }[] = [
  { id: "auth", label: "Cuenta", hint: "Paso 1" },
  { id: "preferences", label: "Preferencias", hint: "Paso 2" },
];

function isInteractive(state: AuthState): boolean {
  return state.kind === "idle" || state.kind === "validation_error";
}

type RegistrationWizardProps = {
  initialStep?: WizardStep;
};

export function RegistrationWizard({ initialStep = "auth" }: RegistrationWizardProps) {
  const [state, dispatch] = useAuthState();
  const [step, setStep] = useState<WizardStep>(initialStep);

  const currentIndex = STEPS.findIndex((s) => s.id === step);
  const isAuthStep = step === "auth";
  const isLocked = !isInteractive(state);

  function handleAuthAdvance(): void {
    setStep("preferences");
    dispatch({ type: "reset" });
  }

  return (
    <div
      className="space-y-6"
      data-state={state.kind}
      data-step={step}
      aria-busy={state.kind === "loading"}
    >
      <StepIndicator currentIndex={currentIndex} state={state} />
      <div
        key={step}
        role="region"
        aria-live="polite"
        aria-atomic="false"
        className="animate-in fade-in-0 slide-in-from-right-6 duration-300 ease-out"
      >
        {isAuthStep ? (
          <Step1Auth
            state={state}
            dispatch={dispatch}
            locked={isLocked}
            onAdvance={handleAuthAdvance}
            onOnboardingResume={() => setStep("preferences")}
          />
        ) : (
          <Step2Preferences
            state={state}
            locked={isLocked}
            onBack={() => {
              if (!isLocked) setStep("auth");
            }}
          />
        )}
      </div>
    </div>
  );
}

function StepIndicator({
  currentIndex,
  state,
}: {
  currentIndex: number;
  state: AuthState;
}) {
  return (
    <ol
      className="flex items-center gap-2 sm:gap-3"
      aria-label="Progreso del registro"
    >
      {STEPS.map((s, idx) => {
        const isCurrent = idx === currentIndex;
        const isDone = idx < currentIndex;
        const isPending = state.kind === "loading" && isCurrent;
        return (
          <li
            key={s.id}
            className="flex flex-1 items-center gap-2 sm:gap-3"
            aria-current={isCurrent ? "step" : undefined}
          >
            <span
              className={cn(
                "inline-flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold transition-colors",
                isDone && "border-primary bg-primary text-primary-foreground",
                isCurrent && !isPending && "border-primary text-primary",
                isCurrent && isPending && "border-primary text-primary",
                !isCurrent &&
                  !isDone &&
                  "border-border text-muted-foreground",
              )}
              aria-hidden="true"
            >
              {isDone ? (
                <Check className="size-3.5" />
              ) : isPending ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                idx + 1
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[0.65rem] font-medium uppercase tracking-wider text-muted-foreground">
                {s.hint}
              </span>
              <span
                className={cn(
                  "block text-sm font-medium",
                  isCurrent ? "text-foreground" : "text-muted-foreground",
                )}
              >
                {s.label}
              </span>
            </span>
            {idx < STEPS.length - 1 && (
              <span
                aria-hidden="true"
                className={cn(
                  "h-px flex-1",
                  isDone || isCurrent ? "bg-primary/40" : "bg-border",
                )}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}
