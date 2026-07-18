import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { auth } from "./better-auth";
import { getDb } from "@/lib/db/client";
import { financialOnboardingProgress } from "@/lib/db/schema";
import {
  toSessionInfo,
  type SessionInfo,
  type SessionWizardState,
} from "../domain/session";

export type SessionHeaders = {
  setCookies: string[];
};

export type SessionWithHeaders = {
  session: SessionInfo;
  headers: SessionHeaders;
};

export async function getCurrentSession(): Promise<SessionInfo | null> {
  const hdrs = await headers();
  const result = await auth.api.getSession({ headers: hdrs });
  if (!result) return null;
  const wizard = await loadWizardState(result.user.id);
  return toSessionInfo({
    id: result.user.id,
    email: result.user.email,
    emailVerified: result.user.emailVerified,
    image: result.user.image ?? null,
    firstAccess: result.user.firstAccess,
    preferencesCompletedAt: result.user.preferencesCompletedAt,
    preferencesSkippedAt: result.user.preferencesSkippedAt,
    baseCountry: result.user.baseCountry ?? null,
    baseCurrency: result.user.baseCurrency ?? null,
    wizard,
  });
}

export async function refreshSession(): Promise<SessionWithHeaders | null> {
  const hdrs = await headers();
  const result = await auth.api.getSession({
    headers: hdrs,
    query: { disableCookieCache: true },
    returnHeaders: true,
  });

  const response = result.response;
  if (!response) return null;

  const setCookies = extractSetCookies(result.headers);
  const wizard = await loadWizardState(response.user.id);
  return {
    session: toSessionInfo({
      id: response.user.id,
      email: response.user.email,
      emailVerified: response.user.emailVerified,
      image: response.user.image ?? null,
      firstAccess: response.user.firstAccess,
      preferencesCompletedAt: response.user.preferencesCompletedAt,
      preferencesSkippedAt: response.user.preferencesSkippedAt,
      baseCountry: response.user.baseCountry ?? null,
      baseCurrency: response.user.baseCurrency ?? null,
      wizard,
    }),
    headers: { setCookies },
  };
}

export async function loadWizardState(userId: string): Promise<SessionWizardState> {
  try {
    const db = getDb();
    const rows = await db
      .select({
        reentryFlag: financialOnboardingProgress.reentryFlag,
        currentStep: financialOnboardingProgress.currentStep,
        completedSteps: financialOnboardingProgress.completedSteps,
        finishedAt: financialOnboardingProgress.finishedAt,
        skippedAt: financialOnboardingProgress.skippedAt,
      })
      .from(financialOnboardingProgress)
      .where(eq(financialOnboardingProgress.userId, userId))
      .limit(1);
    if (rows.length === 0) {
      return {
        reentryFlag: true,
        currentStep: "country_currency",
        completedSteps: [],
        finishedAt: null,
        skippedAt: null,
      };
    }
    const row = rows[0];
    let completed: string[] = [];
    try {
      const parsed = JSON.parse(row.completedSteps) as unknown;
      if (Array.isArray(parsed)) completed = parsed.filter((v) => typeof v === "string");
    } catch {
      completed = [];
    }
    return {
      reentryFlag: row.reentryFlag,
      currentStep: row.currentStep,
      completedSteps: completed,
      finishedAt: row.finishedAt,
      skippedAt: row.skippedAt,
    };
  } catch {
    return {
      reentryFlag: true,
      currentStep: "country_currency",
      completedSteps: [],
      finishedAt: null,
      skippedAt: null,
    };
  }
}

function extractSetCookies(headers: Headers): string[] {
  const values: string[] = [];
  headers.forEach((value, key) => {
    if (key.toLowerCase() === "set-cookie") {
      values.push(value);
    }
  });
  return values;
}
