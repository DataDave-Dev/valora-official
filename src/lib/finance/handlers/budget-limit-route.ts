import { NextResponse, type NextRequest } from "next/server";

import { getCurrentSession } from "@/lib/auth/services/session";
import { logError } from "@/lib/shared/log";

import { parseBudgetMonthParam } from "../domain/budget";
import { removeBudgetLimit } from "../services/budgets";
import {
  budgetFailureResponse,
  budgetInternalError,
  budgetUnauthorized,
  budgetValidationResponse,
} from "./budgets-response";

type Context = { params: Promise<{ categoryId: string }> };

export async function DELETE(req: NextRequest, context: Context): Promise<NextResponse> {
  const session = await getCurrentSession();
  if (!session) return budgetUnauthorized();

  const month = parseBudgetMonthParam(new URL(req.url).searchParams.get("periodo"));
  if (!month.ok) return budgetValidationResponse("Periodo invalido.", month.errors);

  const { categoryId } = await context.params;

  try {
    const result = await removeBudgetLimit(session.user.id, month.value, categoryId);
    if (!result.ok) return budgetFailureResponse(result.error);
    return NextResponse.json({ ok: true, budget: result.value });
  } catch (error) {
    logError("budgets.removeLimit", error, {
      userId: session.user.id,
      month: month.value.key,
    });
    return budgetInternalError("No pudimos eliminar el tope.");
  }
}
