"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, CheckCircle2, Eye, EyeOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popup } from "@/components/ui/popup";
import type { AuthFieldError } from "@/lib/auth/client/states";
import {
  initialLoginFormState,
  initialResendState,
} from "@/lib/auth/client/form-states";
import {
  loginAction,
  resendVerificationAction,
} from "@/lib/auth/handlers/actions";

function ErrorPopup({ message }: { message: string }) {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;
  return (
    <Popup variant="error" onClose={() => setDismissed(true)}>
      {message}
    </Popup>
  );
}

function FieldError({ id, message }: { id: string; message: string | undefined }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="text-xs text-destructive">
      {message}
    </p>
  );
}

function ResendForm({ email, onSent }: { email: string; onSent: () => void }) {
  const [resendState, formAction, isPending] = useActionState(
    resendVerificationAction,
    initialResendState,
  );
  const autoCloseTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (resendState.status === "sent") {
      autoCloseTimerRef.current = window.setTimeout(() => {
        onSent();
      }, 1500);
      return () => {
        if (autoCloseTimerRef.current !== null) {
          window.clearTimeout(autoCloseTimerRef.current);
        }
      };
    }
    return undefined;
  }, [resendState.status, onSent]);

  const resendError =
    resendState.status === "error" || resendState.status === "rate_limited"
      ? resendState.message
      : null;

  return (
    <form action={formAction} className="space-y-2">
      <input type="hidden" name="email" value={email} />
      <Button
        type="submit"
        variant="outline"
        size="sm"
        disabled={isPending || resendState.status === "sent"}
        className="border-destructive/40 bg-card text-destructive hover:bg-destructive/10 hover:text-destructive"
      >
        {resendState.status === "sent" && (
          <>
            <Check className="size-4" aria-hidden="true" />
            Email enviado
          </>
        )}
        {resendState.status !== "sent" && (isPending || resendState.status === "validation_error") && (
          <>
            <Loader2 className="animate-spin" aria-hidden="true" />
            {resendState.status === "validation_error" ? "Email inválido" : "Enviando..."}
          </>
        )}
        {resendState.status !== "sent" &&
          !isPending &&
          resendState.status !== "validation_error" && (
            "Reenviar email de verificación"
          )}
        {resendState.status === "error" || resendState.status === "rate_limited"
          ? "Reintentar"
          : null}
      </Button>
      {resendError && (
        <p role="alert" className="text-xs text-destructive">
          {resendError}
        </p>
      )}
    </form>
  );
}

function UnverifiedPopup({ email, keySeed }: { email: string; keySeed: string }) {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;
  return (
    <Popup
      variant="error"
      title="Verifica tu email"
      onClose={() => setDismissed(true)}
      className="sm:max-w-md"
    >
      <div className="space-y-3">
        <p>
          Tu cuenta <span className="font-medium">{email}</span> aun no
          esta verificada. Revisa tu bandeja y confirma el email para
          poder iniciar sesión.
        </p>
        <ResendForm
          key={keySeed}
          email={email}
          onSent={() => setDismissed(true)}
        />
      </div>
    </Popup>
  );
}

export function LoginForm({ confirmation }: { confirmation: boolean }) {
  const [state, formAction, isPending] = useActionState(
    loginAction,
    initialLoginFormState,
  );

  const [showPassword, setShowPassword] = useState(false);

  const fieldErrors: AuthFieldError[] =
    state.status === "validation_error" ? (state.errors ?? []) : [];
  const emailError = fieldErrors.find((e) => e.field === "email")?.message;
  const passwordError = fieldErrors.find(
    (e) => e.field === "password",
  )?.message;
  const errorMessage =
    state.status === "error" || state.status === "rate_limited"
      ? (state.message ?? null)
      : null;
  const unverifiedEmail =
    state.status === "unverified" && state.email ? state.email : null;

  function startGoogleOAuth(): void {
    window.location.href = "/api/auth/sign-in/google?callbackURL=/post-auth";
  }

  return (
    <>
      {confirmation && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-primary/30 bg-primary/10 p-3 text-sm text-primary"
        >
          <CheckCircle2
            className="size-4 shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <p>
            Si el email existe, te enviamos un enlace para restablecer tu
            contraseña.
          </p>
        </div>
      )}
      {errorMessage && (
        <ErrorPopup key={`error-${state.message ?? ""}`} message={errorMessage} />
      )}
      {unverifiedEmail && (
        <UnverifiedPopup
          key={`unverified-${unverifiedEmail}-${state.message ?? ""}`}
          email={unverifiedEmail}
          keySeed={`resend-${unverifiedEmail}-${state.message ?? ""}`}
        />
      )}
      <form
        action={formAction}
        aria-busy={isPending}
        noValidate
        className="space-y-5"
      >
        <fieldset disabled={isPending} className="space-y-5">
          <div className="space-y-2.5">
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
              className="h-11"
            />
            <FieldError id="email-error" message={emailError} />
          </div>
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="password">Contraseña</Label>
              <Link
                href="/recuperar-contraseña"
                className="text-xs text-muted-foreground hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:rounded-sm"
              >
                Olvidé mi contraseña
              </Link>
            </div>
            <div className="relative">
              <Input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Tu contraseña"
                required
                aria-invalid={passwordError ? true : undefined}
                aria-describedby={passwordError ? "password-error" : undefined}
                className="h-11 pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={
                  showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
                }
                aria-pressed={showPassword}
                className="absolute inset-y-0 right-0 inline-flex min-w-11 items-center justify-center px-3 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 rounded-r-lg"
              >
                {showPassword ? (
                  <EyeOff className="size-4" aria-hidden="true" />
                ) : (
                  <Eye className="size-4" aria-hidden="true" />
                )}
              </button>
            </div>
            <FieldError id="password-error" message={passwordError} />
          </div>
          <div className="flex items-center gap-2">
            <input
              id="remember-me"
              name="rememberMe"
              type="checkbox"
              defaultChecked
              className="h-4 w-4 rounded border-input text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            />
            <Label
              htmlFor="remember-me"
              className="text-sm font-normal text-muted-foreground"
            >
              Recordar mi sesión
            </Label>
          </div>
          <Button type="submit" className="h-11 w-full text-[0.9375rem]">
            {isPending ? (
              <>
                <Loader2 className="animate-spin" aria-hidden="true" />
                Procesando...
              </>
            ) : (
              "Iniciar sesión"
            )}
          </Button>
          <div className="relative my-1">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-card px-2 text-muted-foreground">o</span>
            </div>
          </div>
        </fieldset>
      </form>
      <p className="text-center text-sm text-muted-foreground">
        ¿No tienes cuenta?{" "}
        <Link
          href="/registro"
          className="font-medium text-foreground hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:rounded-sm"
        >
          Crear cuenta
        </Link>
      </p>
    </>
  );
}
