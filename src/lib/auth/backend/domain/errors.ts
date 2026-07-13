import { APIError } from "better-auth/api";

export type AuthFailureCode =
  | "validation_error"
  | "invalid_credentials"
  | "unverified"
  | "rate_limited"
  | "internal_error";

export type AuthFieldError = {
  field: string;
  message: string;
};

export type AuthFailure = {
  kind: AuthFailureCode;
  message: string;
  fields?: AuthFieldError[];
  email?: string;
};

export const AUTH_VALIDATION_ERROR: AuthFailure = {
  kind: "validation_error",
  message: "Datos invalidos",
};

export function toAuthFailure(error: unknown): AuthFailure {
  if (error instanceof APIError) {
    const body = error.body as { code?: string; message?: string } | undefined;
    const code = body?.code ?? "";
    const message = body?.message ?? "Error de autenticacion";

    if (code === "INVALID_EMAIL_OR_PASSWORD") {
      return { kind: "invalid_credentials", message: "Email o contrasena incorrectos" };
    }
    if (code === "EMAIL_NOT_VERIFIED") {
      return { kind: "unverified", message: "Debes verificar tu email" };
    }
    if (code === "INVALID_EMAIL") {
      return {
        kind: "validation_error",
        message,
        fields: [{ field: "email", message }],
      };
    }
    if (code === "USER_EMAIL_NOT_FOUND") {
      return { kind: "invalid_credentials", message: "Email o contrasena incorrectos" };
    }
    if (error.status === 429) {
      return { kind: "rate_limited", message: "Demasiados intentos. Intenta mas tarde." };
    }
    return { kind: "internal_error", message: "Error de autenticacion" };
  }
  return { kind: "internal_error", message: "Error de autenticacion" };
}
