"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AlertCircle, Check, CheckCircle2, Eye, EyeOff, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { AuthFieldError } from "@/lib/auth/states";
import {
  initialLoginFormState,
  initialResendState,
  loginAction,
  resendVerificationAction,
} from "@/lib/auth/backend/handlers/actions";

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

function ErrorPopup({ message }: { message: string }) {
  const [dismissed, setDismissed] = useState(false);
  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") setDismissed(true);
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, []);
  if (dismissed) return null;
  return (
    <div
      role="alert"
      aria-live="assertive"
      className="fixed top-4 right-4 left-4 z-50 rounded-lg border border-destructive bg-destructive/10 p-4 text-destructive shadow-lg backdrop-blur-sm animate-in fade-in slide-in-from-top-5 sm:left-auto sm:w-full sm:max-w-sm"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="size-5 shrink-0" aria-hidden="true" />
        <p className="flex-1 text-sm font-medium">{message}</p>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Cerrar"
          className="-mr-1 -mt-1 inline-flex min-h-11 min-w-11 items-center justify-center rounded p-2 text-destructive/80 transition-colors hover:bg-destructive/20 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive/50"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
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
            {resendState.status === "validation_error" ? "Email invalido" : "Enviando..."}
          </>
        )}
        {resendState.status !== "sent" &&
          !isPending &&
          resendState.status !== "validation_error" && (
            "Reenviar email de verificacion"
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
  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") setDismissed(true);
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, []);
  if (dismissed) return null;
  return (
    <div
      role="alert"
      aria-labelledby="unverified-title"
      aria-describedby="unverified-desc"
      className="fixed top-4 right-4 left-4 z-50 rounded-lg border border-destructive bg-destructive/10 p-4 text-destructive shadow-lg backdrop-blur-sm animate-in fade-in slide-in-from-top-5 sm:left-auto sm:w-full sm:max-w-md"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="size-5 shrink-0" aria-hidden="true" />
        <div className="flex-1 space-y-3">
          <div className="space-y-1">
            <p id="unverified-title" className="text-sm font-semibold">
              Verifica tu email
            </p>
            <p id="unverified-desc" className="text-sm">
              Tu cuenta <span className="font-medium">{email}</span> aun no
              esta verificada. Revisa tu bandeja y confirma el email para
              poder iniciar sesion.
            </p>
          </div>
          <ResendForm
            key={keySeed}
            email={email}
            onSent={() => setDismissed(true)}
          />
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Cerrar"
          className="-mr-1 -mt-1 inline-flex min-h-11 min-w-11 items-center justify-center rounded p-2 text-destructive/80 transition-colors hover:bg-destructive/20 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive/50"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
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
            contrasena.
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
        className="space-y-4"
      >
        <fieldset disabled={isPending} className="space-y-4">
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
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="password">Contrasena</Label>
              <Link
                href="/recuperar-contrasena"
                className="text-xs text-muted-foreground hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:rounded-sm"
              >
                Olvide mi contrasena
              </Link>
            </div>
            <div className="relative">
              <Input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Tu contrasena"
                required
                aria-invalid={passwordError ? true : undefined}
                aria-describedby={passwordError ? "password-error" : undefined}
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={
                  showPassword ? "Ocultar contrasena" : "Mostrar contrasena"
                }
                aria-pressed={showPassword}
                className="absolute inset-y-0 right-0 inline-flex min-h-11 min-w-11 items-center justify-center px-3 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 rounded-r-lg"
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
          <Button type="submit" className="w-full">
            {isPending ? (
              <>
                <Loader2 className="animate-spin" aria-hidden="true" />
                Procesando...
              </>
            ) : (
              "Iniciar sesion"
            )}
          </Button>
          <div className="relative my-2">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-card px-2 text-muted-foreground">o</span>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            className="w-full bg-card"
            onClick={startGoogleOAuth}
          >
            <GoogleIcon className="size-4" />
            Iniciar sesion con Google
          </Button>
        </fieldset>
      </form>
      <p className="text-center text-sm text-muted-foreground">
        No tienes cuenta?{" "}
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
