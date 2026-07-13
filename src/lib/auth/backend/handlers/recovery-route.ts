import { NextResponse } from "next/server";
import { requestPasswordReset } from "../services/recovery";

export async function POST(request: Request): Promise<NextResponse> {
  let email: string;
  try {
    const body = (await request.json()) as { email?: unknown };
    email = typeof body.email === "string" ? body.email.trim() : "";
  } catch {
    return NextResponse.json(
      { ok: false, error: { kind: "validation_error", message: "Cuerpo invalido" } },
      { status: 400 },
    );
  }

  const result = await requestPasswordReset(email);
  if (result.ok) {
    return NextResponse.json({ ok: true });
  }
  const status = result.error.kind === "validation_error" ? 400 : 500;
  return NextResponse.json({ ok: false, error: result.error }, { status });
}
