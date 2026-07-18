import { NextResponse } from "next/server";

import type { AccountFailure } from "../services/accounts";
import type { AccountFieldError } from "../domain/accounts";

export function accountValidationResponse(
  message: string,
  fields: AccountFieldError[] = [],
) {
  return NextResponse.json(
    { ok: false, error: { kind: "validation_error", message, fields } },
    { status: 422 },
  );
}

export function accountFailureResponse(error: AccountFailure) {
  const status =
    error.kind === "not_found"
      ? 404
      : error.kind === "conflict"
        ? 409
        : 422;
  return NextResponse.json({ ok: false, error }, { status });
}
