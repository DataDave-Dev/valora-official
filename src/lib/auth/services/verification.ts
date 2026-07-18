import { headers } from "next/headers";
import { APIError } from "better-auth/api";
import { auth } from "./better-auth";
import { getClientIp } from "@/lib/shared/http-ip";
import { logError, logEvent } from "@/lib/shared/log";
import { checkAndRecord } from "./rate-limit";
import { validateEmail, type AuthFieldError } from "@/lib/auth/domain/validation";

export type ResendErrorKind =
  | "validation_error"
  | "rate_limited"
  | "internal_error";

export type ResendError = {
  kind: ResendErrorKind;
  message: string;
  fields?: AuthFieldError[];
};

export type ResendResult =
  | { ok: true }
  | { ok: false; error: ResendError };

export async function resendVerificationEmail(
  email: string,
): Promise<ResendResult> {
  const normalized = email.trim().toLowerCase();
  const validation = validateEmail(normalized);
  if (validation.length > 0) {
    return {
      ok: false,
      error: {
        kind: "validation_error",
        message: "Email inválido",
        fields: validation,
      },
    };
  }

  const ip = await getClientIp();
  const rate = await checkAndRecord("verify", `verify:${normalized}:${ip}`);
  if (!rate.allowed) {
    logEvent("auth.verify.rate_limited", { email: normalized, ip, retryAfter: rate.retryAfter });
    return {
      ok: false,
      error: {
        kind: "rate_limited",
        message: "Demasiadas solicitudes. Intenta más tarde.",
      },
    };
  }

  try {
    const hdrs = await headers();
    await auth.api.sendVerificationEmail({
      body: { email: normalized, callbackURL: "/post-auth" },
      headers: hdrs,
    });
    logEvent("auth.verify.resent", { email: normalized });
    return { ok: true };
  } catch (err) {
    if (err instanceof APIError) {
      if (err.status === 429) {
        return {
          ok: false,
          error: {
            kind: "rate_limited",
            message: "Demasiadas solicitudes. Intenta más tarde.",
          },
        };
      }
      if ((err.body as { code?: string } | undefined)?.code === "VERIFICATION_EMAIL_NOT_ENABLED") {
        return {
          ok: false,
          error: {
            kind: "internal_error",
            message: "Verificación no habilitada",
          },
        };
      }
    }
    logError("auth.verify.error", err, { email: normalized });
    return {
      ok: false,
      error: {
        kind: "internal_error",
        message: "Error al enviar el email",
      },
    };
  }
}
