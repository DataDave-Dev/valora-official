import { eq } from "drizzle-orm";
import { getDb } from "../../auth/backend/db/client";
import { users } from "../../auth/backend/db/schema";
import { logFinanceError } from "../lib/log";
import {
  type CurrencyContext,
  normalizeCurrencyCode,
} from "../domain/currency";

export type { CurrencyContext, CurrencyResolution } from "../domain/currency";
export {
  resolveEntityCurrency,
  isValidCurrencyCode,
  normalizeCurrencyCode,
} from "../domain/currency";

export async function getBaseCurrency(
  userId: string,
): Promise<CurrencyContext> {
  try {
    const db = getDb();
    const rows = await db
      .select({
        baseCurrency: users.baseCurrency,
        baseCountry: users.baseCountry,
      })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    if (rows.length === 0) {
      return { userId, baseCurrency: null, baseCountry: null };
    }
    return {
      userId,
      baseCurrency: normalizeCurrencyCode(rows[0].baseCurrency),
      baseCountry: rows[0].baseCountry?.toUpperCase() ?? null,
    };
  } catch (err) {
    logFinanceError("finance.currency.read.error", err, { userId });
    return { userId, baseCurrency: null, baseCountry: null };
  }
}
