import { headers } from "next/headers";
import { APIError } from "better-auth/api";
import { eq } from "drizzle-orm";
import { auth } from "./better-auth";
import { getDb } from "@/lib/db/client";
import { users } from "@/lib/db/schema";
import { getClientIp } from "@/lib/shared/http-ip";
import { logError, logEvent } from "@/lib/shared/log";
import { toAuthFailure, type AuthFailure } from "../domain/errors";
import { toSessionInfo, type SessionInfo } from "../domain/session";
import { checkAndRecord, type RateLimitResult } from "./rate-limit";
import { loadWizardState } from "./session";

export type LoginOk = {
  ok: true;
  session: SessionInfo;
};

export type LoginResult = LoginOk | { ok: false; error: AuthFailure };

export async function loginWithPassword(input: {
  email: string;
  password: string;
  rememberMe?: boolean;
}): Promise<LoginResult> {
  const email = input.email.trim().toLowerCase();
  const ip = await getClientIp();
  const rateKey = `login:${email}:${ip}`;

  const rate = await checkAndRecord("login", rateKey);
  if (!rate.allowed) {
    logEvent("auth.login.rate_limited", { email, ip, retryAfter: rate.retryAfter });
    return {
      ok: false,
      error: {
        kind: "rate_limited",
        message: "Demasiados intentos. Intenta más tarde.",
      },
    };
  }

  try {
    const hdrs = await headers();
    const result = await auth.api.signInEmail({
      body: { email, password: input.password, rememberMe: input.rememberMe ?? true },
      headers: hdrs,
      returnHeaders: true,
    });

    const user = result.response.user;
    logEvent("auth.login.success", { userId: user.id });
    const wizard = await loadWizardState(user.id);
    return {
      ok: true,
      session: toSessionInfo({
        id: user.id,
        email: user.email,
        emailVerified: user.emailVerified,
        firstAccess: user.firstAccess,
        preferencesCompletedAt: user.preferencesCompletedAt,
        preferencesSkippedAt: user.preferencesSkippedAt,
        baseCountry: user.baseCountry ?? null,
        baseCurrency: user.baseCurrency ?? null,
        wizard,
      }),
    };
  } catch (err) {
    if (err instanceof APIError) {
      const failure = toAuthFailure(err);
      if (failure.kind === "unverified") {
        logEvent("auth.login.unverified", { email });
        return { ok: false, error: { ...failure, email } };
      }
      logEvent("auth.login.failed", {
        email,
        code: (err.body as { code?: string } | undefined)?.code,
      });
      return { ok: false, error: failure };
    }
    logError("auth.login.error", err, { email });
    return {
      ok: false,
      error: { kind: "internal_error", message: "Error de autenticación" },
    };
  }
}

export type RegisterInput = {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
};

export type RegisterOk = {
  ok: true;
  userId: string;
  email: string;
};

export type RegisterResult =
  | RegisterOk
  | { ok: false; error: AuthFailure };

function isNetworkError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  const msg = err.message.toLowerCase();
  return (
    err.name === "TypeError" ||
    msg.includes("fetch failed") ||
    msg.includes("network") ||
    msg.includes("econnrefused") ||
    msg.includes("enotfound") ||
    msg.includes("etimedout") ||
    msg.includes("failed to fetch")
  );
}

export async function registerWithPassword(
  input: RegisterInput,
): Promise<RegisterResult> {
  const email = input.email.trim().toLowerCase();
  const firstName = input.firstName.trim();
  const lastName = input.lastName.trim();
  const fullName = `${firstName} ${lastName}`.trim();

  const ip = await getClientIp();
  const rate = await checkAndRecord("login", `register:${email}:${ip}`);
  if (!rate.allowed) {
    logEvent("auth.register.rate_limited", { email, ip, retryAfter: rate.retryAfter });
    return {
      ok: false,
      error: {
        kind: "rate_limited",
        message: "Demasiados intentos. Intenta más tarde.",
      },
    };
  }

  try {
    const hdrs = await headers();
    const result = await auth.api.signUpEmail({
      body: {
        email,
        password: input.password,
        name: fullName,
        firstName,
        lastName,
      },
      headers: hdrs,
    });

    const user = result.user;
    logEvent("auth.register.success", { userId: user.id });
    return { ok: true, userId: user.id, email };
  } catch (err) {
    if (err instanceof APIError) {
      const code = (err.body as { code?: string } | undefined)?.code ?? "";
      if (code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL") {
        const existing = await findUserByEmail(email);
        if (existing && !existing.emailVerified) {
          logEvent("auth.register.unverified_existing", { email });
          return {
            ok: false,
            error: {
              kind: "unverified",
              message: "Esta cuenta ya existe pero su email aún no está verificado",
              email,
            },
          };
        }
        logEvent("auth.register.email_taken", { email });
        return {
          ok: false,
          error: {
            kind: "validation_error",
            message: "Este email ya está registrado",
            fields: [{ field: "email", message: "Este email ya está registrado" }],
          },
        };
      }
      if (code === "INVALID_EMAIL") {
        return {
          ok: false,
          error: {
            kind: "validation_error",
            message: "Email no válido",
            fields: [{ field: "email", message: "Email no válido" }],
          },
        };
      }
      if (code === "PASSWORD_TOO_SHORT" || code === "PASSWORD_TOO_LONG") {
        return {
          ok: false,
          error: {
            kind: "validation_error",
            message:
              code === "PASSWORD_TOO_SHORT"
                ? "La contraseña es muy corta"
                : "La contraseña es muy larga",
            fields: [{ field: "password", message: "La contraseña no cumple los requisitos" }],
          },
        };
      }
      if (err.status === 429) {
        return {
          ok: false,
          error: { kind: "rate_limited", message: "Demasiados intentos. Intenta más tarde." },
        };
      }
      logError("auth.register.error", err, { email, code });
      return {
        ok: false,
        error: { kind: "internal_error", message: "No pudimos crear tu cuenta. Intenta de nuevo." },
      };
    }
    if (isNetworkError(err)) {
      logError("auth.register.network_error", err, { email });
      return {
        ok: false,
        error: {
          kind: "internal_error",
          message: "No pudimos conectar. Revisa tu conexión e intenta de nuevo.",
        },
      };
    }
    logError("auth.register.error", err, { email });
    return {
      ok: false,
      error: { kind: "internal_error", message: "No pudimos crear tu cuenta. Intenta de nuevo." },
    };
  }
}

async function findUserByEmail(
  email: string,
): Promise<{ emailVerified: boolean } | null> {
  try {
    const db = getDb();
    const rows = await db
      .select({ emailVerified: users.emailVerified })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    return rows[0] ?? null;
  } catch {
    return null;
  }
}

export async function logout(): Promise<{ ok: true }> {
  const hdrs = await headers();
  await auth.api.signOut({ headers: hdrs });
  return { ok: true };
}

export type _RateLimitResult = RateLimitResult;
