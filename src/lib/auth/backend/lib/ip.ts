import { headers } from "next/headers";

export async function getClientIp(): Promise<string> {
  const hdrs = await headers();
  const forwarded = hdrs.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const real = hdrs.get("x-real-ip");
  if (real) return real;
  return "unknown";
}
