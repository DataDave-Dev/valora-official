import { NextResponse } from "next/server";
import { logout } from "../services/auth";

export async function POST(): Promise<NextResponse> {
  const result = await logout();
  return NextResponse.json(result);
}
