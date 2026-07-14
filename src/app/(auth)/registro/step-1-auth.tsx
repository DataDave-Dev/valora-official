"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AlertCircle, Check, Circle, Eye, EyeOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { checkPasswordRules } from "@/lib/auth/validation";
import {
  initialRegisterFormState,
  initialResendState,
} from "@/lib/auth/backend/handlers/form-states";
import {
  registerAction,
  resendVerificationAction,
} from "@/lib/auth/backend/handlers/actions";
import type { AuthAction, AuthState } from "@/lib/auth/states";

type Step1AuthProps = {
  state: AuthState;
  dispatch: React.Dispatch<AuthAction>;
  locked: boolean;
  onAdvance: () => void;
  onOnboardingResume: () => void;
};

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="text-xs text-destructive">
      {message}
    </p>
  );
}

function PasswordStrengthChecklist({ password }: { password: string }) {
  const rules = checkPasswordRules(password);
  return (
    <ul
      aria-label="Requisitos de contraseña"
      className="space-y-1 text-xs"
    >
      {rules.map((rule) => (
        <li
          key={rule.label}
          className={cn(
            "flex items-center gap-1.5",
            rule.met ? "text-primary" : "text-muted-foreground",
          )}
        >
          {rule.met ? (
            <Check className="size-3" aria-hidden="true" />
          ) : (
            <Circle className="size-3" aria-hidden="true" />
          )}
          <span>{rule.label}</span>
        </li>
      ))}
    </ul>
  );
}

function ResendVerificationInline({ email }: { email: string }) {
  const [resendState, formAction, isPending] = useActionState(
    resendVerificationAction,
    initialResendState,
  );
  const resendError =
    resendState.status === "error" || resendState.status === "rate_limited"
      ? resendState.message
      : null;

  return (
    <form action={formAction} className="space-y-2">
      <input type="hidden" name="email" value={email} />
      <div className="flex flex-wrap items-center gap-2">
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
          {resendState.status !== "sent" && isPending && (
            <>
              <Loader2 className="animate-spin" aria-hidden="true" />
              Enviando...
            </>
          )}
          {resendState.status !== "sent" &&
            !isPending &&
            resendState.status !== "validation_error" &&
            "Reenviar email de verificación"}
          {resendState.status === "validation_error" && "Email inválido"}
          {resendState.status === "error" || resendState.status === "rate_limited"
            ? "Reintentar"
            : null}
        </Button>
        <Link
          href="/login"
          className="text-xs font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:rounded-sm"
        >
          Ir a login
        </Link>
      </div>
      {resendError && (
        <p role="alert" className="text-xs text-destructive">
          {resendError}
        </p>
      )}
    </form>
  );
}

export function Step1Auth({
  state,
  dispatch,
  locked,
  onAdvance,
}: Step1AuthProps) {
  const [formState, formAction, isPending] = useActionState(
    registerAction,
    initialRegisterFormState,
  );
  const [showPassword, setShowPassword] = useState(false);
  const advancedRef = useRef(false);
  const lastErrorsRef = useRef<typeof formState.errors>(undefined);
  const [values, setValues] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    confirmPassword: "",
    terms: false,
  });

  useEffect(() => {
    if (isPending) {
      dispatch({ type: "submit" });
    } else if (state.kind === "loading") {
      dispatch({ type: "reset" });
    }
  }, [isPending, dispatch, state.kind]);

  useEffect(() => {
    if (formState.status === "account_created" && !advancedRef.current) {
      advancedRef.current = true;
      dispatch({ type: "success", destination: "/wizard" });
      onAdvance();
    }
  }, [formState.status, dispatch, onAdvance]);

  useEffect(() => {
    if (formState.status !== "validation_error") {
      lastErrorsRef.current = formState.errors;
      return;
    }
    const prevErrors = lastErrorsRef.current;
    const nextErrors = formState.errors ?? [];
    lastErrorsRef.current = nextErrors;
    if (prevErrors === nextErrors) return;

    setValues((prev) => {
      const next: typeof prev = { ...prev };
      for (const err of nextErrors) {
        if (err.field === "terms") {
          next.terms = false;
        } else if (
          err.field === "firstName" ||
          err.field === "lastName" ||
          err.field === "email" ||
          err.field === "password" ||
          err.field === "confirmPassword"
        ) {
          next[err.field] = "";
        }
      }
      return next;
    });
  }, [formState]);

  const errors =
    formState.status === "validation_error" ? (formState.errors ?? []) : [];
  const errorByField = (field: string): string | undefined =>
    errors.find((e) => e.field === field)?.message;
  const termsError = errorByField("terms");
  const generalError =
    formState.status === "error" || formState.status === "rate_limited"
      ? (formState.message ?? "Ocurrió un error. Intenta de nuevo.")
      : null;
  const unverifiedEmail =
    formState.status === "unverified" && formState.email
      ? formState.email
      : null;

  return (
    <div className="space-y-4" data-testid="registration-step-1">
      {unverifiedEmail && (
        <div
          role="alert"
          aria-labelledby="unverified-existing-title"
          aria-describedby="unverified-existing-desc"
          className="space-y-3 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <p
                id="unverified-existing-title"
                className="font-semibold text-foreground"
              >
                Esta cuenta ya existe
              </p>
              <p id="unverified-existing-desc">
                El email <span className="font-medium">{unverifiedEmail}</span>{" "}
                ya está registrado pero aún no fue verificado. Te reenviamos el
                enlace o puedes iniciar sesión si ya lo verificaste.
              </p>
            </div>
          </div>
          <ResendVerificationInline email={unverifiedEmail} />
        </div>
      )}

      {generalError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          <AlertCircle className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
          <p>{generalError}</p>
        </div>
      )}

      <form
        action={formAction}
        aria-busy={isPending}
        noValidate
        className="space-y-4"
      >
        <fieldset
          disabled={isPending || locked}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="firstName">Nombre</Label>
              <Input
                id="firstName"
                name="firstName"
                type="text"
                autoComplete="given-name"
                placeholder="Tu nombre"
                required
                value={values.firstName}
                onChange={(e) =>
                  setValues((v) => ({ ...v, firstName: e.target.value }))
                }
                aria-invalid={errorByField("firstName") ? true : undefined}
                aria-describedby={
                  errorByField("firstName") ? "firstName-error" : undefined
                }
              />
              <FieldError
                id="firstName-error"
                message={errorByField("firstName")}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="lastName">Apellidos</Label>
              <Input
                id="lastName"
                name="lastName"
                type="text"
                autoComplete="family-name"
                placeholder="Tus apellidos"
                required
                value={values.lastName}
                onChange={(e) =>
                  setValues((v) => ({ ...v, lastName: e.target.value }))
                }
                aria-invalid={errorByField("lastName") ? true : undefined}
                aria-describedby={
                  errorByField("lastName") ? "lastName-error" : undefined
                }
              />
              <FieldError
                id="lastName-error"
                message={errorByField("lastName")}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="tu@email.com"
              required
              value={values.email}
              onChange={(e) =>
                setValues((v) => ({ ...v, email: e.target.value }))
              }
              aria-invalid={errorByField("email") ? true : undefined}
              aria-describedby={errorByField("email") ? "email-error" : undefined}
            />
            <FieldError id="email-error" message={errorByField("email")} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Contraseña</Label>
            <div className="relative">
              <Input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Crea una contraseña"
                required
                value={values.password}
                onChange={(e) =>
                  setValues((v) => ({ ...v, password: e.target.value }))
                }
                aria-invalid={errorByField("password") ? true : undefined}
                aria-describedby={
                  errorByField("password") ? "password-error" : undefined
                }
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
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
            <p className="text-xs text-muted-foreground">
              Tu contraseña debe cumplir:
            </p>
            <PasswordStrengthChecklist password={values.password} />
            <FieldError
              id="password-error"
              message={errorByField("password")}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirmPassword">Confirmar contraseña</Label>
            <Input
              id="confirmPassword"
              name="confirmPassword"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Repite tu contraseña"
              required
              value={values.confirmPassword}
              onChange={(e) =>
                setValues((v) => ({ ...v, confirmPassword: e.target.value }))
              }
              aria-invalid={
                errorByField("confirmPassword") ? true : undefined
              }
              aria-describedby={
                errorByField("confirmPassword")
                  ? "confirmPassword-error"
                  : undefined
              }
            />
            <FieldError
              id="confirmPassword-error"
              message={errorByField("confirmPassword")}
            />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="terms"
              className={cn(
                "flex items-start gap-2 text-sm leading-relaxed text-foreground",
                "cursor-pointer select-none",
                termsError && "text-destructive",
              )}
            >
              <input
                id="terms"
                name="terms"
                type="checkbox"
                checked={values.terms}
                onChange={(e) =>
                  setValues((v) => ({ ...v, terms: e.target.checked }))
                }
                className="mt-0.5 size-4 shrink-0 rounded border-input text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                aria-invalid={termsError ? true : undefined}
                aria-describedby={termsError ? "terms-error" : undefined}
              />
              <span>
                Acepto los{" "}
                <Link
                  href="/terminos"
                  className="font-medium underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:rounded-sm"
                >
                  terminos de servicio
                </Link>{" "}
                y la{" "}
                <Link
                  href="/privacidad"
                  className="font-medium underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:rounded-sm"
                >
                  politica de privacidad
                </Link>
                .
              </span>
            </label>
            <FieldError id="terms-error" message={termsError} />
          </div>

          <Button type="submit" className="w-full">
            {isPending ? (
              <>
                <Loader2 className="animate-spin" aria-hidden="true" />
                Creando cuenta...
              </>
            ) : (
              "Crear cuenta"
            )}
          </Button>
        </fieldset>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        ¿Ya tienes cuenta?{" "}
        <Link
          href="/login"
          className="font-medium text-foreground hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:rounded-sm"
        >
          Iniciar sesión
        </Link>
      </p>
    </div>
  );
}
