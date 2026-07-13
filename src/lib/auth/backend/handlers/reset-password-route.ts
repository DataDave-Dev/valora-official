import { NextResponse } from "next/server";
import { resetPasswordWithToken } from "../services/recovery";

export async function POST(request: Request): Promise<NextResponse> {
  let token: string;
  let password: string;
  try {
    const body = (await request.json()) as { token?: unknown; newPassword?: unknown };
    token = typeof body.token === "string" ? body.token : "";
    password = typeof body.newPassword === "string" ? body.newPassword : "";
  } catch {
    return NextResponse.json(
      { ok: false, error: { kind: "validation_error", message: "Cuerpo invalido" } },
      { status: 400 },
    );
  }

  if (!token) {
    return NextResponse.json(
      { ok: false, error: { kind: "validation_error", message: "Token requerido" } },
      { status: 400 },
    );
  }

  const result = await resetPasswordWithToken(token, password);
  if (result.ok) {
    return NextResponse.json({ ok: true });
  }
  const status =
    result.error.kind === "validation_error"
      ? 400
      : result.error.kind === "invalid_token"
        ? 400
        : 500;
  return NextResponse.json({ ok: false, error: result.error }, { status });
}
