import { NextResponse } from "next/server";

import type { MovementFailure } from "../services/movements";

export function movementFailureResponse(failure: MovementFailure): NextResponse {
  const status =
    failure.kind === "not_found" ? 404 : failure.kind === "conflict" ? 409 : 422;
  return NextResponse.json({ ok: false, error: failure }, { status });
}

export function movementValidationResponse(
  message: string,
  fields?: Array<{ field: string; message: string }>,
): NextResponse {
  return NextResponse.json(
    { ok: false, error: { kind: "validation_error", message, fields } },
    { status: 422 },
  );
}
