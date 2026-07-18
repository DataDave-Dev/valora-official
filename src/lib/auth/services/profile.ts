import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { users } from "@/lib/db/schema";
import type { ProfileFormValues, ProfileUpdateInput } from "../domain/profile";

export type ProfileRecord = {
  firstName: string;
  lastName: string;
  name: string;
  image: string | null;
  email: string;
  baseCountry: string | null;
  baseCurrency: string | null;
};

/** Lee los campos de perfil para poblar el formulario (email solo lectura). */
export async function loadUserProfile(
  userId: string,
): Promise<ProfileFormValues | null> {
  const db = getDb();
  const rows = await db
    .select({
      firstName: users.firstName,
      lastName: users.lastName,
      image: users.image,
      email: users.email,
      baseCountry: users.baseCountry,
      baseCurrency: users.baseCurrency,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  return rows[0] ?? null;
}

/**
 * Persiste solo los campos de perfil editables del usuario de la sesion y
 * deriva `name` en el servidor como fuente unica de verdad.
 */
export async function updateUserProfile(
  userId: string,
  input: ProfileUpdateInput,
): Promise<ProfileRecord | null> {
  const name = `${input.firstName} ${input.lastName}`.trim();
  const db = getDb();
  const rows = await db
    .update(users)
    .set({
      firstName: input.firstName,
      lastName: input.lastName,
      name,
      baseCountry: input.baseCountry,
      baseCurrency: input.baseCurrency,
      updatedAt: new Date(),
    })
    .where(eq(users.id, userId))
    .returning({
      firstName: users.firstName,
      lastName: users.lastName,
      name: users.name,
      image: users.image,
      email: users.email,
      baseCountry: users.baseCountry,
      baseCurrency: users.baseCurrency,
    });
  return rows[0] ?? null;
}
