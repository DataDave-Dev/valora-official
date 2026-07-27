import { NextResponse, type NextRequest } from "next/server";

import { getCurrentSession } from "@/lib/auth/services/session";
import { logError } from "@/lib/shared/log";

import { parseBudgetMonthParam, validateBudgetLimitInput } from "../domain/budget";
import {
  getBudgetForMonth,
  getPreviousMonthLimits,
  listBudgetableCategories,
  upsertBudgetLimit,
} from "../services/budgets";
import {
  budgetFailureResponse,
  budgetInternalError,
  budgetUnauthorized,
  budgetValidationResponse,
} from "./budgets-response";

/** Moneda con la que se crea el presupuesto de un mes nuevo, si el cuerpo no trae otra. */
const FALLBACK_CURRENCY = "MXN";

export async function GET(req: NextRequest): Promise<NextResponse> {
  const session = await getCurrentSession();
  if (!session) return budgetUnauthorized();

  const month = parseBudgetMonthParam(new URL(req.url).searchParams.get("periodo"));
  if (!month.ok) return budgetValidationResponse("Periodo invalido.", month.errors);

  try {
    // Leer nunca escribe: un mes sin presupuesto responde `budget: null` y la vista
    // ofrece crearlo. Se adjunta el mes anterior para que pueda ofrecer copiarlo.
    const budget = await getBudgetForMonth(session.user.id, month.value);
    const [categories, previous] = await Promise.all([
      listBudgetableCategories(session.user.id, month.value),
      budget ? Promise.resolve(null) : getPreviousMonthLimits(session.user.id, month.value),
    ]);

    return NextResponse.json({ ok: true, budget, categories, previous });
  } catch (error) {
    logError("budgets.get", error, { userId: session.user.id, month: month.value.key });
    return budgetInternalError("No pudimos cargar el presupuesto.");
  }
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

  const validation = validateBudgetLimitInput(body);
  if (!validation.ok) {
    return budgetValidationResponse("Revisa los datos del tope.", validation.errors);
  }

  try {
    // El presupuesto se resuelve por la sesion y el mes de la URL. Cualquier `userId`
    // que venga en el cuerpo se ignora por construccion: nunca se lee.
    const result = await upsertBudgetLimit(
      session.user.id,
      month.value,
      validation.value,
      FALLBACK_CURRENCY,
    );
    if (!result.ok) return budgetFailureResponse(result.error);
    return NextResponse.json({ ok: true, budget: result.value });
  } catch (error) {
    logError("budgets.upsertLimit", error, {
      userId: session.user.id,
      month: month.value.key,
    });
    return budgetInternalError("No pudimos guardar el tope.");
  }
}
