import { NextResponse, type NextRequest } from "next/server";

import { getCurrentSession } from "@/lib/auth/services/session";
import { logError } from "@/lib/shared/log";

import {
  inactivateAccount,
  reactivateAccount,
} from "../services/accounts";
import { accountFailureResponse, accountValidationResponse } from "./accounts-response";

type RouteContext = { params: Promise<{ id: string }> };

async function withSession(
  req: NextRequest,
  context: RouteContext,
  action: "inactivate" | "reactivate",
) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { ok: false, error: { kind: "unauthorized", message: "Sesion requerida" } },
      { status: 401 },
    );
  }

  const { id } = await context.params;
  if (!id) return accountValidationResponse("Cuenta invalida.");

  try {
    const result =
      action === "inactivate"
        ? await inactivateAccount(session.user.id, id)
        : await reactivateAccount(session.user.id, id);
    if (!result.ok) return accountFailureResponse(result.error);
    return NextResponse.json({ ok: true, account: result.value });
  } catch (error) {
    logError(`accounts.${action}`, error, { userId: session.user.id, accountId: id });
    return NextResponse.json(
      {
        ok: false,
        error: {
          kind: "internal_error",
          message:
            action === "inactivate"
              ? "No pudimos inactivar la cuenta."
              : "No pudimos reactivar la cuenta.",
        },
      },
      { status: 500 },
    );
  }
}

export function inactivateAccountRoute(
  req: NextRequest,
  context: RouteContext,
) {
  return withSession(req, context, "inactivate");
}

export function reactivateAccountRoute(
  req: NextRequest,
  context: RouteContext,
) {
  return withSession(req, context, "reactivate");
}
