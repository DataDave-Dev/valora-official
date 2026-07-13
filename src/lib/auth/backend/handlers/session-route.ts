import { NextResponse } from "next/server";
import { getCurrentSession } from "../services/session";

export async function GET(): Promise<NextResponse> {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { authenticated: false },
      { status: 401 },
    );
  }
  return NextResponse.json({ authenticated: true, session });
}
