import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { auth } from "@/lib/auth/services/better-auth";
import { getDb } from "@/lib/db/client";
import {
  financialOnboardingProgress,
  users,
  type FinancialOnboardingProgress,
} from "@/lib/db/schema";
import { applyCatalogCustomizations } from "./catalog";
import { materializeDraftIn } from "./wizard-materialize";
import { logError, logEvent } from "@/lib/shared/log";
import {
  type WizardFailure,
  type WizardFieldError,
  WIZARD_INTERNAL_ERROR,
  WIZARD_NOT_AUTHENTICATED,
  WizardServiceError,
  toWizardFailure,
} from "../domain/errors";
import {
  type WizardDraft,
  type WizardState,
  type WizardStep,
  buildWizardState,
  emptyWizardDraft,
  isWizardStep,
  serializeCompletedSteps,
  serializeDraft,
} from "../domain/wizard";

export type WizardServiceResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: WizardFailure };

async function getAuthedUserId(): Promise<string | null> {
  const hdrs = await headers();
  const session = await auth.api.getSession({ headers: hdrs });
  return session?.user?.id ?? null;
}

export async function getWizardStateForCurrentUser(): Promise<
  WizardServiceResult<WizardState>
> {
  try {
    const userId = await getAuthedUserId();
    if (!userId) {
      return { ok: false, error: WIZARD_NOT_AUTHENTICATED };
    }
    const state = await getWizardStateByUserId(userId);
    return { ok: true, value: state };
  } catch (err) {
    logError("finance.wizard.read.error", err);
    if (err instanceof WizardServiceError) return { ok: false, error: err.failure };
    return { ok: false, error: toWizardFailure(err) };
  }
}

export async function getWizardStateByUserId(
  userId: string,
): Promise<WizardState> {
  const db = getDb();
  const rows = await db
    .select()
    .from(financialOnboardingProgress)
    .where(eq(financialOnboardingProgress.userId, userId))
    .limit(1);

  if (rows.length === 0) {
    return {
      currentStep: "country_currency",
      completedSteps: [],
      reentryFlag: true,
      draft: emptyWizardDraft,
      finishedAt: null,
      skippedAt: null,
    };
  }

  return buildWizardState(rows[0]);
}

export type SaveStepInput = {
  step: WizardStep;
  draft: WizardDraft;
  markCompleted: boolean;
  navigateTo?: WizardStep;
};

export async function saveWizardStep(
  input: SaveStepInput,
): Promise<WizardServiceResult<WizardState>> {
  try {
    const userId = await getAuthedUserId();
    if (!userId) {
      return { ok: false, error: WIZARD_NOT_AUTHENTICATED };
    }
    const state = await saveWizardStepInternal(userId, input);
    return { ok: true, value: state };
  } catch (err) {
    logError("finance.wizard.save.error", err, { step: input.step });
    if (err instanceof WizardServiceError) return { ok: false, error: err.failure };
    return { ok: false, error: toWizardFailure(err) };
  }
}

async function saveWizardStepInternal(
  userId: string,
  input: SaveStepInput,
): Promise<WizardState> {
  const db = getDb();
  const existing = await loadRow(userId);
  const completed = new Set<WizardStep>(parseCompletedSteps(existing?.completedSteps ?? null));
  if (input.markCompleted) {
    completed.add(input.step);
  }
  const nextStep = input.navigateTo ?? null;
  const draft = mergeDraft(existing?.draftData, input.draft);

  const patch: Partial<FinancialOnboardingProgress> = {
    currentStep: nextStep && isWizardStep(nextStep) ? nextStep : input.step,
    completedSteps: serializeCompletedSteps(Array.from(completed)),
    draftData: serializeDraft(draft),
    reentryFlag: true,
    updatedAt: new Date(),
  };

  if (!existing) {
    await db.insert(financialOnboardingProgress).values({
      id: randomUUID(),
      userId,
      reentryFlag: true,
      currentStep: patch.currentStep ?? input.step,
      completedSteps: patch.completedSteps ?? "[]",
      draftData: patch.draftData ?? "{}",
      finishedAt: null,
      skippedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  } else {
    await db
      .update(financialOnboardingProgress)
      .set(patch)
      .where(eq(financialOnboardingProgress.userId, userId));
  }

  if (input.draft.countryCurrency) {
    await db
      .update(users)
      .set({
        baseCountry: input.draft.countryCurrency.country,
        baseCurrency: input.draft.countryCurrency.currency,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));
  }

  if (input.step === "catalog" && input.draft.catalog) {
    const result = await applyCatalogCustomizations(userId, input.draft.catalog);
    logEvent("finance.catalog.applied", { userId, ...result });
  }

  const fresh = await loadRow(userId);
  if (!fresh) {
    throw new WizardServiceError(WIZARD_INTERNAL_ERROR);
  }
  logEvent("finance.wizard.save.ok", {
    userId,
    step: input.step,
    completed: patch.completedSteps,
  });
  return buildWizardState(fresh);
}

export async function completeWizard(): Promise<
  WizardServiceResult<WizardState>
> {
  try {
    const userId = await getAuthedUserId();
    if (!userId) {
      return { ok: false, error: WIZARD_NOT_AUTHENTICATED };
    }
    const existing = await loadRow(userId);
    if (!existing) {
      return {
        ok: false,
        error: {
          kind: "conflict",
          message: "Debes iniciar el wizard antes de finalizarlo.",
        },
      };
    }
    if (existing.finishedAt) {
      return {
        ok: false,
        error: {
          kind: "conflict",
          message: "El onboarding ya fue finalizado.",
        },
      };
    }

    const stateBeforeClose = buildWizardState(existing);
    const now = new Date();
    const db = getDb();

    // Materialize + write the remapped draft back + close, atomically. The
    // write-back is what keeps a re-run from duplicating rows.
    const counts = db.transaction((tx) => {
      const result = materializeDraftIn(tx, userId, stateBeforeClose.draft);
      tx.update(financialOnboardingProgress)
        .set({
          draftData: serializeDraft(result.draft),
          reentryFlag: false,
          finishedAt: now,
          updatedAt: now,
        })
        .where(eq(financialOnboardingProgress.userId, userId))
        .run();
      return result.counts;
    });

    const fresh = await loadRow(userId);
    logEvent("finance.wizard.complete", { userId, ...counts });
    return { ok: true, value: buildWizardState(fresh ?? existing) };
  } catch (err) {
    logError("finance.wizard.complete.error", err);
    if (err instanceof WizardServiceError) return { ok: false, error: err.failure };
    return { ok: false, error: toWizardFailure(err) };
  }
}

export async function skipWizard(): Promise<WizardServiceResult<WizardState>> {
  try {
    const userId = await getAuthedUserId();
    if (!userId) {
      return { ok: false, error: WIZARD_NOT_AUTHENTICATED };
    }
    const now = new Date();
    const db = getDb();
    const existing = await loadRow(userId);
    if (existing) {
      await db
        .update(financialOnboardingProgress)
        .set({
          reentryFlag: false,
          skippedAt: now,
          updatedAt: now,
        })
        .where(eq(financialOnboardingProgress.userId, userId));
    } else {
      await db.insert(financialOnboardingProgress).values({
        id: randomUUID(),
        userId,
        reentryFlag: false,
        currentStep: "summary",
        completedSteps: "[]",
        draftData: "{}",
        finishedAt: null,
        skippedAt: now,
        createdAt: now,
        updatedAt: now,
      });
    }
    const fresh = await loadRow(userId);
    logEvent("finance.wizard.skip", { userId });
    return { ok: true, value: buildWizardState(fresh!) };
  } catch (err) {
    logError("finance.wizard.skip.error", err);
    if (err instanceof WizardServiceError) return { ok: false, error: err.failure };
    return { ok: false, error: toWizardFailure(err) };
  }
}

async function loadRow(
  userId: string,
): Promise<FinancialOnboardingProgress | null> {
  const db = getDb();
  const rows = await db
    .select()
    .from(financialOnboardingProgress)
    .where(eq(financialOnboardingProgress.userId, userId))
    .limit(1);
  return rows[0] ?? null;
}

function mergeDraft(
  existingRaw: string | null | undefined,
  incoming: WizardDraft,
): WizardDraft {
  if (!existingRaw) return incoming;
  let existing: WizardDraft;
  try {
    existing = JSON.parse(existingRaw) as WizardDraft;
  } catch {
    existing = emptyWizardDraft;
  }
  return {
    ...existing,
    ...incoming,
  };
}

function parseCompletedSteps(raw: string | null): WizardStep[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isWizardStep);
  } catch {
    return [];
  }
}

export function fieldErrorsToFailure(
  fields: WizardFieldError[],
  message: string,
): WizardFailure {
  return { kind: "validation_error", message, fields };
}
