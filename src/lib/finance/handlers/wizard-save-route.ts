import { NextResponse, type NextRequest } from "next/server";
import {
  isWizardStep,
  type WizardDraft,
  type WizardStep,
  validateBankAccounts,
  validateBudgetGoals,
  validateCatalog,
  validateCountryCurrency,
  validateInvestments,
  validateLoans,
} from "../domain/wizard";
import { saveWizardStep } from "../services/wizard";
import type { WizardFailure, WizardFailureCode } from "../domain/errors";
import type { WizardState } from "../domain/wizard";

type SaveBody = {
  step?: unknown;
  draft?: unknown;
  markCompleted?: unknown;
  navigateTo?: unknown;
};

export async function POST(req: NextRequest): Promise<NextResponse> {
  let body: SaveBody;
  try {
    body = (await req.json()) as SaveBody;
  } catch {
    return NextResponse.json(
      { ok: false, error: { kind: "validation_error", message: "Cuerpo invalido" } },
      { status: 422 },
    );
  }

  const step = typeof body.step === "string" && isWizardStep(body.step) ? body.step : null;
  if (!step) {
    return NextResponse.json(
      { ok: false, error: { kind: "validation_error", message: "Paso invalido" } },
      { status: 422 },
    );
  }

  const validation = validateStepDraft(step, body.draft);
  if (!validation.ok) {
    return NextResponse.json(
      { ok: false, error: validation.error },
      { status: 422 },
    );
  }

  const navigateTo =
    typeof body.navigateTo === "string" && isWizardStep(body.navigateTo)
      ? (body.navigateTo as WizardStep)
      : undefined;

  const result = await saveWizardStep({
    step,
    draft: validation.value,
    markCompleted: body.markCompleted === true,
    navigateTo,
  });

  if (!result.ok) {
    return NextResponse.json(
      { ok: false, error: result.error },
      { status: statusFor(result.error.kind) },
    );
  }
  return NextResponse.json({ ok: true, state: serializeState(result.value) });
}

type ValidationOk = { ok: true; value: WizardDraft };
type ValidationFail = { ok: false; error: WizardFailure };

function validateStepDraft(
  step: WizardStep,
  raw: unknown,
): ValidationOk | ValidationFail {
  if (raw === null || raw === undefined) {
    return { ok: true, value: {} };
  }
  const rec = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  switch (step) {
    case "country_currency": {
      const r = validateCountryCurrency(rec.countryCurrency);
      if (!r.ok) {
        return {
          ok: false,
          error: {
            kind: "validation_error",
            message: "Revisa pais y moneda",
            fields: r.errors,
          },
        };
      }
      return { ok: true, value: { countryCurrency: r.value } };
    }
    case "catalog": {
      const r = validateCatalog(rec.catalog);
      if (!r.ok) {
        return {
          ok: false,
          error: {
            kind: "validation_error",
            message: "Revisa los cambios del catalogo",
            fields: r.errors,
          },
        };
      }
      return { ok: true, value: { catalog: r.value } };
    }
    case "bank_accounts": {
      const r = validateBankAccounts(rec.bankAccounts);
      if (!r.ok) {
        return {
          ok: false,
          error: {
            kind: "validation_error",
            message: "Revisa los datos de las cuentas",
            fields: r.errors,
          },
        };
      }
      return { ok: true, value: { bankAccounts: r.value } };
    }
    case "loans": {
      const r = validateLoans(rec.loans);
      if (!r.ok) {
        return {
          ok: false,
          error: {
            kind: "validation_error",
            message: "Revisa los datos de los prestamos",
            fields: r.errors,
          },
        };
      }
      return { ok: true, value: { loans: r.value } };
    }
    case "investments": {
      const r = validateInvestments(rec.investments);
      if (!r.ok) {
        return {
          ok: false,
          error: {
            kind: "validation_error",
            message: "Revisa los datos de las inversiones",
            fields: r.errors,
          },
        };
      }
      return { ok: true, value: { investments: r.value } };
    }
    case "budget_goals": {
      const r = validateBudgetGoals(rec.budgetGoals);
      if (!r.ok) {
        return {
          ok: false,
          error: {
            kind: "validation_error",
            message: "Revisa presupuesto y metas",
            fields: r.errors,
          },
        };
      }
      return { ok: true, value: { budgetGoals: r.value } };
    }
    case "summary": {
      return { ok: true, value: {} };
    }
  }
  return { ok: true, value: {} };
}

function serializeState(state: WizardState): unknown {
  return {
    currentStep: state.currentStep,
    completedSteps: state.completedSteps,
    reentryFlag: state.reentryFlag,
    finishedAt: state.finishedAt?.toISOString() ?? null,
    skippedAt: state.skippedAt?.toISOString() ?? null,
    draft: state.draft,
  };
}

function statusFor(kind: WizardFailureCode): number {
  switch (kind) {
    case "unauthorized":
      return 401;
    case "not_found":
      return 404;
    case "conflict":
      return 409;
    case "validation_error":
      return 422;
    case "internal_error":
    default:
      return 500;
  }
}
