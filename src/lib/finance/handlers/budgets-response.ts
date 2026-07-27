import { NextResponse } from "next/server";

import type { BudgetFieldError } from "../domain/budget";
import type { BudgetFailure } from "../services/budgets";

export function budgetUnauthorized(): NextResponse {
  return NextResponse.json(
    { ok: false, error: { kind: "unauthorized", message: "Sesion requerida" } },
    { status: 401 },
  );
}

export function budgetValidationResponse(
  message: string,
  fields?: BudgetFieldError[],
): NextResponse {
  return NextResponse.json(
    { ok: false, error: { kind: "validation_error", message, fields: fields ?? [] } },
    { status: 400 },
  );
}

/**
 * Un recurso ajeno responde `404`, no `403`: distinguirlos confirmaría al llamante que
 * el presupuesto existe y es de alguien más.
 */
export function budgetFailureResponse(failure: BudgetFailure): NextResponse {
  const status =
    failure.kind === "not_found" ? 404 : failure.kind === "conflict" ? 409 : 400;
  return NextResponse.json(
    {
      ok: false,
      error: { kind: failure.kind, message: failure.message, fields: failure.fields ?? [] },
    },
    { status },
  );
}

export function budgetInternalError(message: string): NextResponse {
  return NextResponse.json(
    { ok: false, error: { kind: "internal_error", message } },
    { status: 500 },
  );
}
