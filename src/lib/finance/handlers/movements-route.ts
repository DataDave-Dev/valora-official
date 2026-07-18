import { NextResponse, type NextRequest } from "next/server";

import { getCurrentSession } from "@/lib/auth/services/session";

import {
  parseMovementListFilters,
  validateMovementInput,
} from "../domain/movement-validation";
import { logError } from "@/lib/shared/log";
import { createMovement, listMovements } from "../services/movements";
import { movementFailureResponse, movementValidationResponse } from "./movement-response";

function unauthorized(): NextResponse {
  return NextResponse.json(
    { ok: false, error: { kind: "unauthorized", message: "Sesion requerida" } },
    { status: 401 },
  );
}

export async function GET(req: NextRequest): Promise<NextResponse> {
  const session = await getCurrentSession();
  if (!session) return unauthorized();

  const filters = parseMovementListFilters(new URL(req.url).searchParams);
  if (!filters.ok) return movementValidationResponse("Revisa los filtros.", filters.errors);

  try {
    const result = await listMovements(session.user.id, filters.value);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    logError("movements.list", error, { userId: session.user.id });
    return NextResponse.json(
      { ok: false, error: { kind: "internal_error", message: "No pudimos cargar movimientos." } },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  const session = await getCurrentSession();
  if (!session) return unauthorized();

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return movementValidationResponse("Cuerpo invalido.");
  }
  const validation = validateMovementInput(body);
  if (!validation.ok) {
    return movementValidationResponse("Revisa los datos del movimiento.", validation.errors);
  }

  try {
    const result = await createMovement(session.user.id, validation.value);
    if (!result.ok) return movementFailureResponse(result.error);
    return NextResponse.json({ ok: true, movement: result.value }, { status: 201 });
  } catch (error) {
    logError("movements.create", error, { userId: session.user.id });
    return NextResponse.json(
      { ok: false, error: { kind: "internal_error", message: "No pudimos guardar el movimiento." } },
      { status: 500 },
    );
  }
}
