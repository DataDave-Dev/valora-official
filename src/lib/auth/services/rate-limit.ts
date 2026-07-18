import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { authRateLimits } from "@/lib/db/schema";

export const RATE_LIMIT_CONFIG = {
  login: { limit: 5, windowSeconds: 15 * 60 },
  recovery: { limit: 3, windowSeconds: 60 * 60 },
  verify: { limit: 3, windowSeconds: 60 * 60 },
} as const;

export type RateLimitScope = keyof typeof RATE_LIMIT_CONFIG;

export type RateLimitOk = {
  allowed: true;
  remaining: number;
};

export type RateLimitDenied = {
  allowed: false;
  retryAfter: number;
};

export type RateLimitResult = RateLimitOk | RateLimitDenied;

export async function checkAndRecord(
  scope: RateLimitScope,
  key: string,
): Promise<RateLimitResult> {
  const { limit, windowSeconds } = RATE_LIMIT_CONFIG[scope];
  return checkAndRecordWithConfig(scope, key, limit, windowSeconds);
}

export async function checkAndRecordWithConfig(
  scope: string,
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<RateLimitResult> {
  const db = getDb();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + windowSeconds * 1000);

  const existing = await db
    .select()
    .from(authRateLimits)
    .where(
      and(eq(authRateLimits.scope, scope), eq(authRateLimits.key, key)),
    )
    .limit(1);

  const row = existing[0];
  if (!row) {
    await db.insert(authRateLimits).values({
      id: randomUUID(),
      scope,
      key,
      count: 1,
      windowStartedAt: now,
      expiresAt,
    });
    return { allowed: true, remaining: limit - 1 };
  }

  if (row.expiresAt.getTime() <= now.getTime()) {
    await db
      .update(authRateLimits)
      .set({ count: 1, windowStartedAt: now, expiresAt })
      .where(eq(authRateLimits.id, row.id));
    return { allowed: true, remaining: limit - 1 };
  }

  if (row.count >= limit) {
    const retryAfter = Math.ceil(
      (row.expiresAt.getTime() - now.getTime()) / 1000,
    );
    return { allowed: false, retryAfter };
  }

  await db
    .update(authRateLimits)
    .set({ count: row.count + 1 })
    .where(eq(authRateLimits.id, row.id));
  return { allowed: true, remaining: limit - row.count - 1 };
}
