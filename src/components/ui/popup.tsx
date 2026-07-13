"use client";

import * as React from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
} from "lucide-react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const popupVariants = cva(
  "fixed top-4 right-4 left-4 z-50 rounded-lg border p-4 shadow-lg backdrop-blur-sm animate-in fade-in slide-in-from-top-5 sm:left-auto sm:w-full sm:max-w-sm",
  {
    variants: {
      variant: {
        error: "border-destructive bg-destructive/10 text-destructive",
        success: "border-primary/30 bg-primary/10 text-primary",
        info: "border-border bg-card text-foreground",
        warning:
          "border-yellow-500/40 bg-yellow-500/10 text-yellow-700 dark:text-yellow-300",
      },
    },
    defaultVariants: {
      variant: "error",
    },
  },
);

const ICONS = {
  error: AlertCircle,
  success: CheckCircle2,
  info: Info,
  warning: AlertTriangle,
} as const;

type PopupVariant = keyof typeof ICONS;

type PopupProps = Omit<React.ComponentProps<"div">, "title"> &
  VariantProps<typeof popupVariants> & {
    title?: React.ReactNode;
    onClose?: () => void;
    autoClose?: number;
    showIcon?: boolean;
  };

function Popup({
  variant = "error",
  title,
  onClose,
  autoClose,
  showIcon = true,
  className,
  children,
  ...props
}: PopupProps) {
  const v: PopupVariant = variant ?? "error";
  const Icon = ICONS[v];

  React.useEffect(() => {
    if (!onClose) return;
    const close = onClose;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") close();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  React.useEffect(() => {
    if (!onClose || !autoClose || autoClose <= 0) return;
    const close = onClose;
    const id = window.setTimeout(close, autoClose);
    return () => window.clearTimeout(id);
  }, [onClose, autoClose]);

  return (
    <div
      role={v === "error" || v === "warning" ? "alert" : "status"}
      data-slot="popup"
      data-variant={v}
      className={cn(popupVariants({ variant: v }), className)}
      {...props}
    >
      <div className="flex items-start gap-3">
        {showIcon && (
          <Icon className="size-5 shrink-0" aria-hidden="true" />
        )}
        <div className="min-w-0 flex-1 space-y-1">
          {title && <p className="text-sm font-semibold">{title}</p>}
          {children && <div className="text-sm">{children}</div>}
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="-mr-1 -mt-1 inline-flex min-h-11 min-w-11 items-center justify-center rounded p-2 opacity-80 transition-colors hover:bg-current/10 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current/50"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}

export { Popup, popupVariants };
export type { PopupProps, PopupVariant };
