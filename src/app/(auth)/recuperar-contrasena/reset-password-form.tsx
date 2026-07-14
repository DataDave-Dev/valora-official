"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { AlertCircle, Eye, EyeOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { initialResetPasswordState } from "@/lib/auth/backend/handlers/form-states";
import { resetPasswordAction } from "@/lib/auth/backend/handlers/actions";
import {
  validatePasswordStrength,
  type AuthFieldError,
} from "@/lib/auth/validation";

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

export function ResetPasswordForm({
  token,
  invalidToken,
}: {
  token: string;
  invalidToken: boolean;
}) {
  const [state, formAction, isPending] = useActionState(
    resetPasswordAction,
    initialResetPasswordState,
  );

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const fieldErrors: AuthFieldError[] =
    state.status === "validation_error" ? (state.errors ?? []) : [];
  const passwordError = fieldErrors.find((e) => e.field === "password")?.message;

  const clientValidationErrors =
    newPassword === ""
      ? []
      : newPassword !== confirmPassword
        ? [{ field: "password", message: "Las contraseñas no coinciden" }]
        : validatePasswordStrength(newPassword);
  const confirmError =
    newPassword !== "" && newPassword !== confirmPassword
      ? "Las contraseñas no coinciden"
      : undefined;
  const showClientError =
    newPassword !== "" && clientValidationErrors.length > 0 && state.status !== "error";
  const displayPasswordError =
    passwordError ?? (showClientError ? clientValidationErrors[0]?.message : undefined);

  const topError =
    state.status === "error" ||
    state.status === "rate_limited" ||
    state.status === "invalid_token"
      ? (state.message ?? "Ocurrió un error. Intenta de nuevo.")
      : null;

  if (invalidToken) {
    return (
      <div className="space-y-4">
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          <AlertCircle className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
          <p>El enlace de recuperación es inválido o ha expirado.</p>
        </div>
        <Button asChild variant="outline" className="w-full">
          <Link href="/recuperar-contraseña">Solicitar uno nuevo</Link>
        </Button>
        <Link
          href="/login"
          className="block text-center text-sm text-muted-foreground hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:rounded-sm"
        >
          Volver a login
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      {topError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          <AlertCircle className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
          <p>{topError}</p>
        </div>
      )}
      <fieldset disabled={isPending} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="newPassword">Nueva contraseña</Label>
          <div className="relative">
            <Input
              id="newPassword"
              name="newPassword"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Mínimo 8 caracteres"
              required
              aria-invalid={displayPasswordError ? true : undefined}
              aria-describedby={
                displayPasswordError ? "newPassword-error" : undefined
              }
              className="pr-10"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={
                showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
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
          <FieldError id="newPassword-error" message={displayPasswordError} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirmPassword">Confirma la contraseña</Label>
          <div className="relative">
            <Input
              id="confirmPassword"
              name="confirmPassword"
              type={showConfirm ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Repite la contraseña"
              required
              aria-invalid={confirmError ? true : undefined}
              aria-describedby={confirmError ? "confirm-error" : undefined}
              className="pr-10"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
            <button
              type="button"
              onClick={() => setShowConfirm((value) => !value)}
              aria-label={
                showConfirm ? "Ocultar contraseña" : "Mostrar contraseña"
              }
              aria-pressed={showConfirm}
              className="absolute inset-y-0 right-0 inline-flex min-h-11 min-w-11 items-center justify-center px-3 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 rounded-r-lg"
            >
              {showConfirm ? (
                <EyeOff className="size-4" aria-hidden="true" />
              ) : (
                <Eye className="size-4" aria-hidden="true" />
              )}
            </button>
          </div>
          <FieldError id="confirm-error" message={confirmError} />
        </div>
        <Button
          type="submit"
          className="w-full"
          disabled={
            isPending ||
            newPassword === "" ||
            newPassword !== confirmPassword ||
            clientValidationErrors.length > 0
          }
        >
          {isPending ? (
            <>
              <Loader2 className="animate-spin" aria-hidden="true" />
              Restableciendo...
            </>
          ) : (
            "Restablecer contraseña"
          )}
        </Button>
      </fieldset>
    </form>
  );
}
