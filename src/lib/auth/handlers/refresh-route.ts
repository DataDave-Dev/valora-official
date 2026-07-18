import { NextResponse } from "next/server";
import { refreshSession } from "../services/session";
import { logAuthError } from "../lib/log";

export async function POST(): Promise<NextResponse> {
  try {
    const result = await refreshSession();
    if (!result) {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }

    const response = NextResponse.json({
      authenticated: true,
      session: result.session,
    });
    for (const cookie of result.headers.setCookies) {
      response.headers.append("Set-Cookie", cookie);
    }
    return response;
  } catch (err) {
    logAuthError("auth.refresh.error", err, {});
    return NextResponse.json(
      { authenticated: false, error: { kind: "internal_error", message: "Error al refrescar la sesión" } },
      { status: 500 },
    );
  }
}
