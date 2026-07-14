"use client";

import { useEffect } from "react";
import { AlertCircle } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function WizardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[wizard] render error", error.message, error.digest);
  }, [error]);

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md space-y-5 rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm">
        <div className="flex items-start gap-3">
          <AlertCircle
            className="size-5 shrink-0 text-destructive"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <h1 className="text-base font-semibold text-foreground">
              No pudimos cargar el wizard
            </h1>
            <p className="text-sm text-muted-foreground">
              Intenta de nuevo. Si el problema sigue, puedes salir y volver
              luego desde tu dashboard.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" onClick={reset}>
            Reintentar
          </Button>
          <Button type="button" variant="ghost" asChild>
            <Link href="/dashboard">Ir al dashboard</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
