"use client";

import { useActionState } from "react";
import Link from "next/link";
import { AlertCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { initialRequestResetState } from "@/lib/auth/backend/handlers/form-states";
import { requestPasswordResetAction } from "@/lib/auth/backend/handlers/actions";

function FieldError({
  id,
  message,
}: {
  id: string;
  message: string | undefined;
}) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="text-xs text-destructive">
      {message}
    </p>
  );
}

export function RecuperarForm() {
  const [state, formAction, isPending] = useActionState(
    requestPasswordResetAction,
    initialRequestResetState,
  );

  const fieldErrors =
    state.status === "validation_error" ? (state.errors ?? []) : [];
  const emailError = fieldErrors.find((e) => e.field === "email")?.message;
  const isSent = state.status === "sent";
  const topError =
    state.status === "rate_limited" || state.status === "error"
      ? state.message
      : null;

  return (
    <>
      {isSent && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-primary/30 bg-primary/10 p-3 text-sm text-primary"
        >
          <AlertCircle className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            Si el email existe, te enviamos un enlace para restablecer tu
            contraseña. Revisa tu bandeja de entrada.
          </p>
        </div>
      )}
      {!isSent && topError && (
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
        noValidate
        className="space-y-4"
      >
        <fieldset disabled={isPending || isSent} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="tu@email.com"
              required
              aria-invalid={emailError ? true : undefined}
              aria-describedby={emailError ? "email-error" : undefined}
            />
            <FieldError id="email-error" message={emailError} />
          </div>
          <Button type="submit" className="w-full">
            {isPending ? (
              <>
                <Loader2 className="animate-spin" aria-hidden="true" />
                Enviando...
              </>
            ) : (
              "Enviar"
            )}
          </Button>
        </fieldset>
      </form>
      <Link
        href="/login"
        className="block text-center text-sm text-muted-foreground hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:rounded-sm"
      >
        Volver a login
      </Link>
      <div className="rounded-lg border border-border bg-muted/40 p-4 text-sm space-y-1">
        <p className="font-medium text-foreground">¿Necesitas ayuda?</p>
        <p className="text-muted-foreground">
          Escríbenos a{" "}
          <a
            href="mailto:soporte@valora.app"
            className="font-medium text-foreground hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:rounded-sm"
          >
            soporte@valora.app
          </a>
        </p>
      </div>
    </>
  );
}
