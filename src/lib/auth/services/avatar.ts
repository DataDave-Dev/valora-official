import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { userAvatars, users } from "@/lib/db/schema";

/** URL interna estable que se guarda en users.image y sirve GET. */
export const AVATAR_URL = "/api/profile/avatar";

export type AvatarData = { mime: string; bytes: Buffer };

/**
 * Guarda (o reemplaza) el avatar del usuario en la tabla BLOB y apunta
 * users.image a la URL interna. Ambas escrituras en una transaccion.
 */
export async function saveAvatar(
  userId: string,
  mime: string,
  bytes: Buffer,
): Promise<void> {
  const db = getDb();
  const now = new Date();
  db.transaction((tx) => {
    tx.insert(userAvatars)
      .values({ userId, mime, bytes, updatedAt: now })
      .onConflictDoUpdate({
        target: userAvatars.userId,
        set: { mime, bytes, updatedAt: now },
      })
      .run();
    tx.update(users)
      .set({ image: AVATAR_URL, updatedAt: now })
      .where(eq(users.id, userId))
      .run();
  });
}

/** Lee los bytes del avatar para servirlo. */
export async function getAvatar(userId: string): Promise<AvatarData | null> {
  const db = getDb();
  const rows = await db
    .select({ mime: userAvatars.mime, bytes: userAvatars.bytes })
    .from(userAvatars)
    .where(eq(userAvatars.userId, userId))
    .limit(1);
  return rows[0] ?? null;
}
