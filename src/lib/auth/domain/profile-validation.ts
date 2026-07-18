import {
  isValidCurrencyCode,
  normalizeCurrencyCode,
} from "../../finance/domain/currency";
import { COUNTRY_OPTIONS } from "../../finance/domain/countries";
import type { ProfileFieldError, ProfileUpdateInput } from "./profile";

export const PROFILE_NAME_MAX = 80;

export type ProfileValidationResult =
  | { ok: true; value: ProfileUpdateInput }
  | { ok: false; errors: ProfileFieldError[] };

function asRecord(raw: unknown): Record<string, unknown> {
  return raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
}

function validateName(
  raw: unknown,
  field: string,
  label: string,
  errors: ProfileFieldError[],
): string {
  const value = typeof raw === "string" ? raw.trim() : "";
  if (value === "") {
    errors.push({ field, message: `${label} es obligatorio.` });
  } else if (value.length > PROFILE_NAME_MAX) {
    errors.push({
      field,
      message: `${label} no puede superar ${PROFILE_NAME_MAX} caracteres.`,
    });
  }
  return value;
}

function validateCountry(raw: unknown, errors: ProfileFieldError[]): string | null {
  if (raw === null || raw === undefined || raw === "") return null;
  const value = typeof raw === "string" ? raw.trim().toUpperCase() : "";
  const known = COUNTRY_OPTIONS.some((c) => c.code === value);
  if (!known) {
    errors.push({ field: "baseCountry", message: "Selecciona un pais valido." });
    return null;
  }
  return value;
}

function validateCurrency(raw: unknown, errors: ProfileFieldError[]): string | null {
  if (raw === null || raw === undefined || raw === "") return null;
  if (!isValidCurrencyCode(raw)) {
    errors.push({
      field: "baseCurrency",
      message: "La moneda debe ser un codigo ISO de 3 letras valido.",
    });
    return null;
  }
  return normalizeCurrencyCode(raw as string);
}

/**
 * Valida y normaliza la entrada de perfil desde una frontera no confiable.
 * `email`, `name` e `image` se ignoran: email no es editable, name lo deriva
 * el servidor y el avatar se gestiona por su propio endpoint.
 */
export function validateProfileInput(raw: unknown): ProfileValidationResult {
  const rec = asRecord(raw);
  const errors: ProfileFieldError[] = [];

  const firstName = validateName(rec.firstName, "firstName", "El nombre", errors);
  const lastName = validateName(rec.lastName, "lastName", "El apellido", errors);
  const baseCountry = validateCountry(rec.baseCountry, errors);
  const baseCurrency = validateCurrency(rec.baseCurrency, errors);

  if (errors.length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: { firstName, lastName, baseCountry, baseCurrency },
  };
}
