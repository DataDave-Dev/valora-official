import { headers } from "next/headers";
import { APIError } from "better-auth/api";
import { auth } from "../better-auth";
import { getClientIp } from "../lib/ip";
import { logAuthError, logAuthEvent } from "../lib/log";
import { toAuthFailure, type AuthFailure } from "../domain/errors";
import { toSessionInfo, type SessionInfo } from "../domain/session";
import { checkAndRecord, type RateLimitResult } from "./rate-limit";

export type LoginOk = {
  ok: true;
  session: SessionInfo;
};

export type LoginResult = LoginOk | { ok: false; error: AuthFailure };

export async function loginWithPassword(input: {
  email: string;
  password: string;
}): Promise<LoginResult> {
  const email = input.email.trim().toLowerCase();
  const ip = await getClientIp();
  const rateKey = `login:${email}:${ip}`;

  const rate = await checkAndRecord("login", rateKey);
  if (!rate.allowed) {
    logAuthEvent("auth.login.rate_limited", { email, ip, retryAfter: rate.retryAfter });
    return {
      ok: false,
      error: {
        kind: "rate_limited",
        message: "Demasiados intentos. Intenta mas tarde.",
      },
    };
  }

  try {
    const hdrs = await headers();
    const result = await auth.api.signInEmail({
      body: { email, password: input.password },
      headers: hdrs,
      returnHeaders: true,
    });

    const user = result.response.user;
    logAuthEvent("auth.login.success", { userId: user.id });
    return { ok: true, session: toSessionInfo(user) };
  } catch (err) {
    if (err instanceof APIError) {
      const failure = toAuthFailure(err);
      if (failure.kind === "unverified") {
        logAuthEvent("auth.login.unverified", { email });
        return { ok: false, error: { ...failure, email } };
      }
      logAuthEvent("auth.login.failed", {
        email,
        code: (err.body as { code?: string } | undefined)?.code,
      });
      return { ok: false, error: failure };
    }
    logAuthError("auth.login.error", err, { email });
    return {
      ok: false,
      error: { kind: "internal_error", message: "Error de autenticacion" },
    };
  }
}

export async function logout(): Promise<{ ok: true }> {
  const hdrs = await headers();
  await auth.api.signOut({ headers: hdrs });
  return { ok: true };
}

export type _RateLimitResult = RateLimitResult;
