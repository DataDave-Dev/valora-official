import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { auth } from "../better-auth";
import { getDb } from "../db/client";
import { users } from "../db/schema";
import { logAuthError, logAuthEvent } from "../lib/log";
import { toAuthFailure, type AuthFailure } from "../domain/errors";

export type PrimaryGoal =
  | "ahorrar"
  | "mejorar_credito"
  | "organizar_finanzas"
  | "tomar_mejores_decisiones";

export type SavePreferencesInput = {
  primaryGoal: PrimaryGoal;
  skipped: boolean;
};

export type SavePreferencesResult =
  | { ok: true }
  | { ok: false; error: AuthFailure };

export async function savePreferences(
  input: SavePreferencesInput,
): Promise<SavePreferencesResult> {
  const hdrs = await headers();
  const session = await auth.api.getSession({ headers: hdrs });
  if (!session) {
    return {
      ok: false,
      error: { kind: "invalid_credentials", message: "No hay sesion activa" },
    };
  }

  const userId = session.user.id;
  const now = new Date();
  const patch = input.skipped
    ? { preferencesSkippedAt: now }
    : { preferencesCompletedAt: now };

  try {
    const db = getDb();
    await db.update(users).set(patch).where(eq(users.id, userId));
    logAuthEvent("auth.preferences.saved", {
      userId,
      skipped: input.skipped,
      goal: input.skipped ? null : input.primaryGoal,
    });
    return { ok: true };
  } catch (err) {
    logAuthError("auth.preferences.error", err, { userId });
    return {
      ok: false,
      error: toAuthFailure(err),
    };
  }
}
