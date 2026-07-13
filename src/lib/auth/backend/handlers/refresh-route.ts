import { NextResponse } from "next/server";
import { refreshSession } from "../services/session";

export async function POST(): Promise<NextResponse> {
  const result = await refreshSession();
  if (!result) {
    return NextResponse.json(
      { authenticated: false },
      { status: 401 },
    );
  }

  const response = NextResponse.json({
    authenticated: true,
    session: result.session,
  });
  for (const cookie of result.headers.setCookies) {
    response.headers.append("Set-Cookie", cookie);
  }
  return response;
}
