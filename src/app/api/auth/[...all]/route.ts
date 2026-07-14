import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/backend/better-auth";
import { logAuthError } from "@/lib/auth/backend/lib/log";

const handler = async (request: Request): Promise<Response> => {
  try {
    return await auth.handler(request);
  } catch (err) {
    logAuthError("auth.handler.error", err, { path: new URL(request.url).pathname });
    return NextResponse.json(
      { ok: false, error: { kind: "internal_error", message: "Error interno de autenticacion" } },
      { status: 500 },
    );
  }
};

export const GET = handler;
export const POST = handler;
