import { NextResponse, type NextRequest } from "next/server";
import { getWizardStateForCurrentUser } from "../services/wizard";
import type { WizardState } from "../domain/wizard";
import type { WizardFailureCode } from "../domain/errors";

export async function GET(_req: NextRequest): Promise<NextResponse> {
  const result = await getWizardStateForCurrentUser();
  if (!result.ok) {
    return NextResponse.json(
      { ok: false, error: result.error },
      { status: statusFor(result.error.kind) },
    );
  }
  return NextResponse.json({ ok: true, state: serializeState(result.value) });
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
