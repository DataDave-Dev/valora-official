"use client";

import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export type StepFooterProps = {
  confirmingSkip: boolean;
  isSubmitting: boolean;
  submitLabel?: string;
  submittingLabel?: string;
  onConfirmSkip: () => void;
  onSkip: () => void;
  onCancelSkip: () => void;
  onSubmit: () => void;
};

export function StepFooter({
  confirmingSkip,
  isSubmitting,
  submitLabel = "Continuar",
  submittingLabel = "Guardando...",
  onConfirmSkip,
  onSkip,
  onCancelSkip,
  onSubmit,
}: StepFooterProps) {
  return (
    <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:items-center sm:justify-end">
      {confirmingSkip ? (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2">
          <span className="text-sm text-muted-foreground">
            Saltar este paso?
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onSkip}
            disabled={isSubmitting}
          >
            Si, saltar
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onCancelSkip}
            disabled={isSubmitting}
          >
            Volver
          </Button>
        </div>
      ) : (
        <>
          <Button
            type="button"
            variant="ghost"
            onClick={onConfirmSkip}
            disabled={isSubmitting}
          >
            Omitir por ahora
          </Button>
          <Button type="button" onClick={onSubmit} disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="animate-spin" aria-hidden="true" />
                {submittingLabel}
              </>
            ) : (
              submitLabel
            )}
          </Button>
        </>
      )}
    </div>
  );
}
