import { NextResponse } from "next/server";
import { logout } from "../services/auth";
import { logAuthError } from "../lib/log";

export async function POST(): Promise<NextResponse> {
  try {
    const result = await logout();
    return NextResponse.json(result);
  } catch (err) {
    logAuthError("auth.logout.error", err, {});
    return NextResponse.json(
      { ok: false, error: { kind: "internal_error", message: "No pudimos cerrar la sesión" } },
      { status: 500 },
    );
  }
}
