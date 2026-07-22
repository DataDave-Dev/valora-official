"use client";

import * as React from "react";
import { AlertTriangle, Lock, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldGroup,
  FieldStack,
  Select,
  TextInput,
} from "@/app/wizard/components/field";
import { COUNTRY_OPTIONS } from "@/lib/finance/domain/countries";
import type {
  ProfileFieldError,
  ProfileFormValues,
} from "@/lib/auth/domain/profile";
import { cn } from "@/lib/utils";

export type { ProfileFieldError, ProfileFormValues };

export type ProfileFormProps = {
  initial: ProfileFormValues;
  fieldErrors?: ReadonlyArray<ProfileFieldError>;
  isSubmitting?: boolean;
  onSubmit?: (values: ProfileFormValues) => void;
  /**
   * Sube el archivo y devuelve la URL del avatar (o null si falla). Lo aporta
   * el contenedor; sin el, el boton queda deshabilitado (p. ej. en Storybook).
   */
  onAvatarUpload?: (file: File) => Promise<string | null>;
};

const AVATAR_ACCEPT = "image/png,image/jpeg,image/webp";

function initialsOf(firstName: string, lastName: string, email: string): string {
  const a = firstName.trim()[0] ?? "";
  const b = lastName.trim()[0] ?? "";
  const joined = `${a}${b}`.toUpperCase();
  return joined || (email.trim()[0] ?? "?").toUpperCase();
}

export function ProfileForm({
  initial,
  fieldErrors = [],
  isSubmitting = false,
  onSubmit,
  onAvatarUpload,
}: ProfileFormProps) {
  const [values, setValues] = React.useState<ProfileFormValues>(initial);
  const [uploadingAvatar, setUploadingAvatar] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const errorOf = (field: string) =>
    fieldErrors.find((e) => e.field === field)?.message;

  const currencyChanged =
    (values.baseCurrency ?? "") !== (initial.baseCurrency ?? "");

  function set<K extends keyof ProfileFormValues>(
    key: K,
    value: ProfileFormValues[K],
  ): void {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  function handleCountryChange(code: string): void {
    const found = COUNTRY_OPTIONS.find((c) => c.code === code);
    setValues((prev) => ({
      ...prev,
      baseCountry: code,
      baseCurrency: found?.currency ?? prev.baseCurrency,
    }));
  }

  function handleSubmit(event: React.FormEvent): void {
    event.preventDefault();
    onSubmit?.(values);
  }

  async function handleAvatarSelected(
    event: React.ChangeEvent<HTMLInputElement>,
  ): Promise<void> {
    const file = event.target.files?.[0];
    event.target.value = ""; // permite re-seleccionar el mismo archivo
    if (!file || !onAvatarUpload) return;
    setUploadingAvatar(true);
    try {
      const url = await onAvatarUpload(file);
      if (url) set("image", `${url}?t=${Date.now()}`);
    } finally {
      setUploadingAvatar(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mx-auto flex max-w-2xl flex-col gap-8">
      <header className="flex flex-col gap-1">
        {/* Shell header owns the single h1; view heading starts at h2. */}
        <h2 className="text-2xl font-semibold tracking-tight">Perfil</h2>
        <p className="text-sm text-muted-foreground">
          Tu informacion personal visible dentro de la aplicacion.
        </p>
      </header>

      <section className="flex items-center gap-4">
        <div
          className={cn(
            "flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-full",
            "bg-muted text-lg font-semibold text-muted-foreground",
          )}
        >
          {values.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={values.image}
              alt="Avatar"
              className="size-full object-cover"
            />
          ) : (
            initialsOf(values.firstName, values.lastName, values.email)
          )}
        </div>
        <div className="flex flex-col items-start gap-1.5">
          <input
            ref={fileInputRef}
            type="file"
            accept={AVATAR_ACCEPT}
            className="hidden"
            onChange={handleAvatarSelected}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!onAvatarUpload || uploadingAvatar}
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload />
            {uploadingAvatar ? "Subiendo..." : "Cambiar avatar"}
          </Button>
          <p className="text-xs leading-none text-muted-foreground">
            PNG, JPG o WEBP, maximo 2 MB.
          </p>
        </div>
      </section>

      <FieldStack>
        <FieldGroup>
          <Field label="Nombre" required error={errorOf("firstName")}>
            <TextInput
              value={values.firstName}
              invalid={Boolean(errorOf("firstName"))}
              onChange={(e) => set("firstName", e.target.value)}
              placeholder="Maria"
            />
          </Field>
          <Field label="Apellido" required error={errorOf("lastName")}>
            <TextInput
              value={values.lastName}
              invalid={Boolean(errorOf("lastName"))}
              onChange={(e) => set("lastName", e.target.value)}
              placeholder="Fernandez"
            />
          </Field>
        </FieldGroup>

        <Field
          label="Email"
          hint="El email se gestiona desde Configuracion > Cuenta."
        >
          <TextInput
            value={values.email}
            disabled
            readOnly
            suffix={<Lock className="size-4" />}
          />
        </Field>

        <FieldGroup>
          <Field label="Pais" error={errorOf("baseCountry")}>
            <Select
              value={values.baseCountry ?? ""}
              invalid={Boolean(errorOf("baseCountry"))}
              onChange={(e) => handleCountryChange(e.target.value)}
            >
              <option value="" disabled>
                Selecciona un pais
              </option>
              {COUNTRY_OPTIONS.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Moneda base" error={errorOf("baseCurrency")}>
            <Select
              value={values.baseCurrency ?? ""}
              invalid={Boolean(errorOf("baseCurrency"))}
              onChange={(e) => set("baseCurrency", e.target.value)}
            >
              <option value="" disabled>
                Selecciona una moneda
              </option>
              {COUNTRY_OPTIONS.map((c) => (
                <option key={c.currency} value={c.currency}>
                  {c.currency} - {c.currencyName}
                </option>
              ))}
            </Select>
          </Field>
        </FieldGroup>

        {currencyChanged && (
          <div className="flex items-start gap-3 rounded-lg border border-yellow-500/40 bg-yellow-500/10 p-3 text-sm text-yellow-700 dark:text-yellow-300">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            <p>
              Cambiar la moneda base afecta como se muestran cuentas,
              presupuestos, metas y reportes existentes. Se pedira confirmacion
              antes de guardar.
            </p>
          </div>
        )}
      </FieldStack>

      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button type="button" variant="ghost" disabled={isSubmitting}>
          Cancelar
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Guardando..." : "Guardar cambios"}
        </Button>
      </div>
    </form>
  );
}
