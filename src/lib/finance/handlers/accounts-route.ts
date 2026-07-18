import { NextResponse, type NextRequest } from "next/server";

import { getCurrentSession } from "@/lib/auth/services/session";
import { logError } from "@/lib/shared/log";

import {
  parseAccountStatusFilter,
  validateAccountInput,
} from "../domain/accounts";
import { createAccount, listAccounts } from "../services/accounts";
import {
  accountFailureResponse,
  accountValidationResponse,
} from "./accounts-response";

function unauthorized() {
  return NextResponse.json(
    { ok: false, error: { kind: "unauthorized", message: "Sesion requerida" } },
    { status: 401 },
  );
}

export async function GET(req: NextRequest): Promise<NextResponse> {
  const session = await getCurrentSession();
  if (!session) return unauthorized();

  try {
    const status = parseAccountStatusFilter(new URL(req.url).searchParams);
    const items = await listAccounts(session.user.id, status);
    return NextResponse.json({ ok: true, items });
  } catch (error) {
    logError("accounts.list", error, { userId: session.user.id });
    return NextResponse.json(
      { ok: false, error: { kind: "internal_error", message: "No pudimos cargar las cuentas." } },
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
    const result = await createAccount(session.user.id, validation.value);
    if (!result.ok) return accountFailureResponse(result.error);
    return NextResponse.json({ ok: true, account: result.value }, { status: 201 });
  } catch (error) {
    logError("accounts.create", error, { userId: session.user.id });
    return NextResponse.json(
      { ok: false, error: { kind: "internal_error", message: "No pudimos guardar la cuenta." } },
      { status: 500 },
    );
  }
}
