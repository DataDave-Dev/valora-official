import { headers } from "next/headers";
import { APIError } from "better-auth/api";
import {
  AUTH_RESET_CALLBACK_PATH,
  auth,
} from "../better-auth";
import { getClientIp } from "../lib/ip";
import { logAuthError, logAuthEvent } from "../lib/log";
import { checkAndRecord } from "./rate-limit";
import {
  type RecoveryFailure,
  type RecoveryResult,
} from "../domain/recovery";
import { validateEmail, validatePasswordStrength } from "@/lib/auth/validation";

function mapApiError(err: unknown): RecoveryFailure {
  if (err instanceof APIError) {
    const code = (err.body as { code?: string } | undefined)?.code ?? "";
    if (code === "INVALID_TOKEN") {
      return {
        kind: "invalid_token",
        message: "El enlace de recuperacion es invalido o ha expirado",
      };
    }
    if (err.status === 429) {
      return {
        kind: "rate_limited",
        message: "Demasiados intentos. Intenta mas tarde.",
      };
    }
    if (code === "PASSWORD_TOO_SHORT" || code === "PASSWORD_TOO_LONG") {
      const message =
        code === "PASSWORD_TOO_SHORT"
          ? "La contraseña es muy corta"
          : "La contraseña es muy larga";
      return {
        kind: "validation_error",
        message,
        fields: [{ field: "password", message }],
      };
    }
  }
  return { kind: "internal_error", message: "Error al procesar la solicitud" };
}

export async function requestPasswordReset(
  email: string,
): Promise<RecoveryResult<{ ok: true }>> {
  const normalized = email.trim().toLowerCase();
  const validation = validateEmail(normalized);
  if (validation.length > 0) {
    return {
      ok: false,
      error: {
        kind: "validation_error",
        message: "Email invalido",
        fields: validation,
      },
    };
  }

  const ip = await getClientIp();
  const rate = await checkAndRecord("recovery", `recovery:${normalized}:${ip}`);
  if (!rate.allowed) {
    logAuthEvent("auth.recovery.rate_limited", { email: normalized, ip, retryAfter: rate.retryAfter });
    return {
      ok: false,
      error: {
        kind: "rate_limited",
        message: "Demasiadas solicitudes. Intenta mas tarde.",
      },
    };
  }

  try {
    const hdrs = await headers();
    await auth.api.requestPasswordReset({
      body: { email: normalized, redirectTo: AUTH_RESET_CALLBACK_PATH },
      headers: hdrs,
    });
    logAuthEvent("auth.recovery.requested", { email: normalized });
    return { ok: true, value: { ok: true } };
  } catch (err) {
    logAuthError("auth.recovery.error", err, { email: normalized });
    return { ok: false, error: mapApiError(err) };
  }
}

export async function resetPasswordWithToken(
  token: string,
  newPassword: string,
): Promise<RecoveryResult<{ ok: true }>> {
  const passwordErrors = validatePasswordStrength(newPassword);
  if (passwordErrors.length > 0) {
    return {
      ok: false,
      error: {
        kind: "validation_error",
        message: "Contraseña no cumple los requisitos",
        fields: passwordErrors,
      },
    };
  }

  try {
    const hdrs = await headers();
    await auth.api.resetPassword({
      body: { newPassword, token },
      headers: hdrs,
    });
    logAuthEvent("auth.recovery.reset", { tokenPrefix: token.slice(0, 8) });
    return { ok: true, value: { ok: true } };
  } catch (err) {
    logAuthError("auth.recovery.error", err, {});
    return { ok: false, error: mapApiError(err) };
  }
}
