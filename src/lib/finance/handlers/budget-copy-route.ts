import { NextResponse, type NextRequest } from "next/server";

import { getCurrentSession } from "@/lib/auth/services/session";
import { logError } from "@/lib/shared/log";

import { parseBudgetMonthParam } from "../domain/budget";
import { copyBudgetFromPreviousMonth } from "../services/budgets";
import {
  budgetFailureResponse,
  budgetInternalError,
  budgetUnauthorized,
  budgetValidationResponse,
} from "./budgets-response";

function readCategoryIds(raw: unknown): string[] | null {
  if (!raw || typeof raw !== "object") return null;
  const value = (raw as { categoryIds?: unknown }).categoryIds;
  if (!Array.isArray(value)) return null;
  return value.filter((item): item is string => typeof item === "string" && item.length > 0);
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  const session = await getCurrentSession();
  if (!session) return budgetUnauthorized();

  const month = parseBudgetMonthParam(new URL(req.url).searchParams.get("periodo"));
  if (!month.ok) return budgetValidationResponse("Periodo invalido.", month.errors);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return budgetValidationResponse("Cuerpo invalido.");
  }

  // Copiar es una accion explicita del usuario sobre las lineas que confirmo, no un
  // volcado del mes anterior: arrastrar categorias que ya no usa seria dato basura.
  const categoryIds = readCategoryIds(body);
  if (!categoryIds || categoryIds.length === 0) {
    return budgetValidationResponse("Selecciona al menos un tope para copiar.", [
      { field: "categoryIds", message: "Selecciona al menos un tope." },
    ]);
  }

  try {
    const result = await copyBudgetFromPreviousMonth(session.user.id, month.value, categoryIds);
    if (!result.ok) return budgetFailureResponse(result.error);
    return NextResponse.json({ ok: true, budget: result.value }, { status: 201 });
  } catch (error) {
    logError("budgets.copy", error, { userId: session.user.id, month: month.value.key });
    return budgetInternalError("No pudimos copiar el presupuesto.");
  }
}
