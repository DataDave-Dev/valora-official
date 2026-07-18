import { NextResponse, type NextRequest } from "next/server";

import { getCurrentSession } from "@/lib/auth/services/session";
import { logError } from "@/lib/shared/log";

import { validateAccountInput } from "../domain/accounts";
import { updateAccount } from "../services/accounts";
import {
  accountFailureResponse,
  accountValidationResponse,
} from "./accounts-response";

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
  if (!id) return accountValidationResponse("Cuenta invalida.");

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return accountValidationResponse("Cuerpo invalido.");
  }

  const validation = validateAccountInput(body);
  if (!validation.ok) {
    return accountValidationResponse(
      "Revisa los datos de la cuenta.",
      validation.errors,
    );
  }

  try {
    const result = await updateAccount(session.user.id, id, validation.value);
    if (!result.ok) return accountFailureResponse(result.error);
    return NextResponse.json({ ok: true, account: result.value });
  } catch (error) {
    logError("accounts.update", error, { userId: session.user.id, accountId: id });
    return NextResponse.json(
      { ok: false, error: { kind: "internal_error", message: "No pudimos actualizar la cuenta." } },
      { status: 500 },
    );
  }
}
