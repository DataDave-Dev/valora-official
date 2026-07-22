"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export type StepHeaderProps = {
  title: string;
  description?: React.ReactNode;
  className?: string;
};

export function StepHeader({ title, description, className }: StepHeaderProps) {
  return (
    <header className={cn("space-y-1.5", className)}>
      <h2 className="text-base font-semibold text-foreground">{title}</h2>
      {description && (
        <p className="text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
      )}
    </header>
  );
}

export type DetailsToggleProps = {
  open: boolean;
  onToggle: () => void;
  openLabel?: string;
  closedLabel?: string;
  className?: string;
};

export function DetailsToggle({
  open,
  onToggle,
  openLabel = "Ocultar detalles",
  closedLabel = "Anadir mas detalles",
  className,
}: DetailsToggleProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={cn(
        "inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:rounded-sm",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "inline-block size-1.5 rounded-full transition-transform",
          open ? "bg-primary rotate-0" : "bg-primary",
        )}
      />
      {open ? openLabel : closedLabel}
    </button>
  );
}
