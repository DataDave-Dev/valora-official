"use client";

import * as React from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popup } from "@/components/ui/popup";
import type {
  ProfileFieldError,
  ProfileFormValues,
} from "@/lib/auth/domain/profile";
import { ProfileForm } from "./profile-form";

type ProfileFormContainerProps = {
  initial: ProfileFormValues;
};

export function ProfileFormContainer({ initial }: ProfileFormContainerProps) {
  const [submitting, setSubmitting] = React.useState(false);
  const [fieldErrors, setFieldErrors] = React.useState<ProfileFieldError[]>([]);
  const [success, setSuccess] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [pending, setPending] = React.useState<ProfileFormValues | null>(null);

  async function persist(values: ProfileFormValues): Promise<void> {
    setSubmitting(true);
    setFieldErrors([]);
    setErrorMsg(null);
    setSuccess(false);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: values.firstName,
          lastName: values.lastName,
          baseCountry: values.baseCountry,
          baseCurrency: values.baseCurrency,
        }),
      });
      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        const error =
          data && typeof data === "object"
            ? (data as { error?: { fields?: ProfileFieldError[]; message?: string } })
                .error
            : undefined;
        if (error?.fields?.length) {
          setFieldErrors(error.fields);
        } else {
          setErrorMsg(error?.message ?? "No se pudo guardar el perfil.");
        }
        return;
      }
      setSuccess(true);
    } catch {
      setErrorMsg("Error de red. Intenta de nuevo.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAvatarUpload(file: File): Promise<string | null> {
    setErrorMsg(null);
    const form = new FormData();
    form.append("file", file);
    try {
      const res = await fetch("/api/profile/avatar", { method: "POST", body: form });
      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        const message =
          data && typeof data === "object"
            ? (data as { error?: { message?: string } }).error?.message
            : undefined;
        setErrorMsg(message ?? "No se pudo subir el avatar.");
        return null;
      }
      return (data as { image?: string }).image ?? null;
    } catch {
      setErrorMsg("Error de red al subir el avatar.");
      return null;
    }
  }

  function handleSubmit(values: ProfileFormValues): void {
    const currencyChanged =
      (values.baseCurrency ?? "") !== (initial.baseCurrency ?? "");
    if (currencyChanged) {
      setPending(values);
      return;
    }
    void persist(values);
  }

  return (
    <>
      <ProfileForm
        initial={initial}
        fieldErrors={fieldErrors}
        isSubmitting={submitting}
        onSubmit={handleSubmit}
        onAvatarUpload={handleAvatarUpload}
      />

      {success && (
        <Popup
          variant="success"
          title="Perfil actualizado"
          onClose={() => setSuccess(false)}
          autoClose={3000}
        >
          Tus cambios se guardaron.
        </Popup>
      )}

      {errorMsg && (
        <Popup variant="error" title="No se pudo guardar" onClose={() => setErrorMsg(null)}>
          {errorMsg}
        </Popup>
      )}

      {pending && (
        <ConfirmCurrencyDialog
          from={initial.baseCurrency}
          to={pending.baseCurrency}
          disabled={submitting}
          onCancel={() => setPending(null)}
          onConfirm={() => {
            const values = pending;
            setPending(null);
            void persist(values);
          }}
        />
      )}
    </>
  );
}

type ConfirmCurrencyDialogProps = {
  from: string | null;
  to: string | null;
  disabled: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

function ConfirmCurrencyDialog({
  from,
  to,
  disabled,
  onConfirm,
  onCancel,
}: ConfirmCurrencyDialogProps) {
  React.useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onCancel();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onCancel]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        aria-hidden="true"
        onClick={onCancel}
        className="absolute inset-0 bg-black/50"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="currency-confirm-title"
        className="relative w-full max-w-md rounded-lg border border-border bg-card p-6 shadow-xl"
      >
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-yellow-600 dark:text-yellow-400" />
          <div className="flex flex-col gap-2">
            <h2 id="currency-confirm-title" className="text-lg font-semibold">
              Cambiar moneda base
            </h2>
            <p className="text-sm text-muted-foreground">
              Cambiaras la moneda base de <strong>{from ?? "—"}</strong> a{" "}
              <strong>{to ?? "—"}</strong>. Esto afecta como se muestran cuentas,
              presupuestos, metas y reportes existentes. Los montos no se
              reconvierten automaticamente.
            </p>
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <Button type="button" variant="ghost" disabled={disabled} onClick={onCancel}>
            Cancelar
          </Button>
          <Button type="button" disabled={disabled} onClick={onConfirm}>
            Si, cambiar moneda
          </Button>
        </div>
      </div>
    </div>
  );
}
