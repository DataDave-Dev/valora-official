import { NextResponse, type NextRequest } from "next/server";

import { getCurrentSession } from "@/lib/auth/services/session";

import { validateMovementInput } from "../domain/movement-validation";
import { logError } from "@/lib/shared/log";
import { updateMovement } from "../services/movements";
import { movementFailureResponse, movementValidationResponse } from "./movement-response";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(
  req: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { ok: false, error: { kind: "unauthorized", message: "Sesion requerida" } },
      { status: 401 },
    );
  }

  const { id } = await context.params;
  if (!id) return movementValidationResponse("Movimiento invalido.");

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
    const result = await updateMovement(session.user.id, id, validation.value);
    if (!result.ok) return movementFailureResponse(result.error);
    return NextResponse.json({ ok: true, movement: result.value });
  } catch (error) {
    logError("movements.update", error, { userId: session.user.id, movementId: id });
    return NextResponse.json(
      { ok: false, error: { kind: "internal_error", message: "No pudimos actualizar el movimiento." } },
      { status: 500 },
    );
  }
}
