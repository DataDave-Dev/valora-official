"use client";

import { useActionState, useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ClipboardList,
  Lightbulb,
  Loader2,
  PiggyBank,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  savePreferencesAction,
} from "@/lib/auth/backend/handlers/actions";
import {
  initialSavePreferencesState,
  type SavePreferencesState,
} from "@/lib/auth/backend/handlers/form-states";
import type { AuthState } from "@/lib/auth/states";

type PrimaryGoal =
  | "ahorrar"
  | "mejorar_credito"
  | "organizar_finanzas"
  | "tomar_mejores_decisiones";

const PRIMARY_GOAL_OPTIONS: {
  value: PrimaryGoal;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
}[] = [
  {
    value: "ahorrar",
    label: "Ahorrar",
    description: "Quiero ahorrar para metas concretas",
    icon: PiggyBank,
  },
  {
    value: "mejorar_credito",
    label: "Mejorar crédito",
    description: "Quiero construir o reparar mi historial crediticio",
    icon: TrendingUp,
  },
  {
    value: "organizar_finanzas",
    label: "Organizar finanzas",
    description: "Quiero ver claro en que se me va el dinero",
    icon: ClipboardList,
  },
  {
    value: "tomar_mejores_decisiones",
    label: "Tomar mejores decisiones",
    description: "Quiero comparar opciones antes de decidir",
    icon: Lightbulb,
  },
];

const DRAFT_STORAGE_KEY = "valora:registration:preferences-draft";

function readDraft(): { primaryGoal: PrimaryGoal | null } | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { primaryGoal?: string };
    if (
      parsed &&
      typeof parsed === "object" &&
      typeof parsed.primaryGoal === "string" &&
      PRIMARY_GOAL_OPTIONS.some((o) => o.value === parsed.primaryGoal)
    ) {
      return { primaryGoal: parsed.primaryGoal as PrimaryGoal };
    }
  } catch {
    return null;
  }
  return null;
}

function writeDraft(primaryGoal: PrimaryGoal | null): void {
  if (typeof window === "undefined") return;
  try {
    if (primaryGoal === null) {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    } else {
      window.localStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify({ primaryGoal }),
      );
    }
  } catch {
    return;
  }
}

type Step2PreferencesProps = {
  state: AuthState;
  locked: boolean;
  onBack: () => void;
};

export function Step2Preferences({ state, locked, onBack }: Step2PreferencesProps) {
  const [selected, setSelected] = useState<PrimaryGoal | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [confirmingSkip, setConfirmingSkip] = useState(false);
  const [formState, formAction, isPending] = useActionState(
    savePreferencesAction,
    initialSavePreferencesState,
  );

  useEffect(() => {
    const draft = readDraft();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional client-only hydration of localStorage draft; matches server-rendered null
    if (draft) setSelected(draft.primaryGoal);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    writeDraft(selected);
  }, [selected, hydrated]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (formState.status === "saved") {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    }
  }, [formState.status]);

  const topError =
    formState.status === "error" || formState.status === "validation_error"
      ? (formState.message ?? "Ocurrió un error. Intenta de nuevo.")
      : null;
  const isLoading = isPending || state.kind === "loading";
  const loading = isLoading;

  function handleSelect(value: PrimaryGoal): void {
    setSelected(value);
    setConfirmingSkip(false);
  }

  return (
    <div className="space-y-4" data-testid="registration-step-2">
      {topError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          <AlertCircle className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
          <p>{topError}</p>
        </div>
      )}

      <form
        action={formAction}
        aria-busy={isPending}
        className="space-y-4"
      >
        <fieldset
          disabled={isLoading || locked}
          className="space-y-4"
        >
          <div
            aria-hidden={loading}
            className={cn(
              "space-y-4 transition-opacity",
              loading && "pointer-events-none opacity-60",
            )}
          >
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-foreground">
                ¿Cuál es tu objetivo principal?
              </h2>
              <p className="text-sm text-muted-foreground">
                Elige uno. Lo usaremos para adaptar tu experiencia.
              </p>
            </div>

            <div className="space-y-2" aria-label="Objetivo principal">
              {PRIMARY_GOAL_OPTIONS.map((option) => {
                const Icon = option.icon;
                const isSelected = selected === option.value;
                const inputId = `goal-${option.value}`;
                return (
                  <label
                    key={option.value}
                    htmlFor={inputId}
                    className={cn(
                      "group flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors",
                      "focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50",
                      isSelected
                        ? "border-primary bg-primary/5"
                        : "border-border bg-card hover:border-primary/40 hover:bg-muted/30",
                    )}
                  >
                    <input
                      id={inputId}
                      type="radio"
                      name="primaryGoal"
                      value={option.value}
                      checked={isSelected}
                      onChange={() => handleSelect(option.value)}
                      className="sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className={cn(
                        "inline-flex size-9 shrink-0 items-center justify-center rounded-md border transition-colors",
                        isSelected
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-background text-muted-foreground group-hover:text-foreground",
                      )}
                    >
                      <Icon className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1 space-y-0.5">
                      <span className="block text-sm font-medium text-foreground">
                        {option.label}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {option.description}
                      </span>
                    </span>
                    <span
                      aria-hidden="true"
                      className={cn(
                        "inline-flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors",
                        isSelected
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-background text-transparent",
                      )}
                    >
                      <Check className="size-3" />
                    </span>
                  </label>
                );
              })}
            </div>

            {confirmingSkip && (
              <div
                role="status"
                className="space-y-2 rounded-lg border border-border bg-muted/40 p-3 text-sm"
              >
                <p className="text-foreground">
                  Si omites, no adaptaremos tu experiencia a un objetivo. Podras
                  cambiarlo despues desde tu perfil.
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setConfirmingSkip(false)}
                    disabled={isLoading || locked}
                  >
                    Seguir eligiendo
                  </Button>
                  <Button
                    type="submit"
                    variant="outline"
                    size="sm"
                    name="skipped"
                    value="true"
                    disabled={isLoading || locked}
                  >
                    Omitir de todos modos
                  </Button>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onBack}
              disabled={isLoading || locked || confirmingSkip}
              className="self-start sm:self-auto"
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
              Volver
            </Button>
            <div className="flex flex-col gap-2 sm:flex-row">
              {!confirmingSkip && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setConfirmingSkip(true)}
                  disabled={isLoading || locked}
                >
                  Omitir
                </Button>
              )}
              <Button
                type="submit"
                name="skipped"
                value="false"
                disabled={!selected || isLoading || locked}
              >
                {isPending ? (
                  <>
                    <Loader2 className="animate-spin" aria-hidden="true" />
                    Guardando...
                  </>
                ) : (
                  "Continuar"
                )}
              </Button>
            </div>
          </div>
        </fieldset>
      </form>
    </div>
  );
}

export type { SavePreferencesState };
