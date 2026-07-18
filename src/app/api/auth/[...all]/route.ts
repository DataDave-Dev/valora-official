import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/services/better-auth";
import { logError } from "@/lib/shared/log";

const handler = async (request: Request): Promise<Response> => {
  try {
    return await auth.handler(request);
  } catch (err) {
    logError("auth.handler.error", err, { path: new URL(request.url).pathname });
    return NextResponse.json(
      { ok: false, error: { kind: "internal_error", message: "Error interno de autenticacion" } },
      { status: 500 },
    );
  }
};

export const GET = handler;
export const POST = handler;
