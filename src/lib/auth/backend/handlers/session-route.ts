import { NextResponse } from "next/server";
import { getCurrentSession } from "../services/session";
import { logAuthError } from "../lib/log";

export async function GET(): Promise<NextResponse> {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }
    return NextResponse.json({ authenticated: true, session });
  } catch (err) {
    logAuthError("auth.session.error", err, {});
    return NextResponse.json(
      { authenticated: false, error: { kind: "internal_error", message: "Error al obtener la sesión" } },
      { status: 500 },
    );
  }
}
