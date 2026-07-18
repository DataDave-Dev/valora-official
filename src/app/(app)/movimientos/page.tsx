import { asc, eq } from "drizzle-orm";
import { redirect } from "next/navigation";

import { getCurrentSession } from "@/lib/auth/services/session";
import { getDb } from "@/lib/db/client";
import { bankAccounts } from "@/lib/db/schema";
import { listUserCategories } from "@/lib/finance/services/catalog";
import {
  createDefaultMovementListSearchParams,
  parseMovementListFilters,
} from "@/lib/finance/domain/movement-validation";
import { listMovements } from "@/lib/finance/services/movements";
import { MovimientosClient } from "./movimientos-client";

type MovimientosPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function toSearchParams(raw: Record<string, string | string[] | undefined>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === "string") params.set(key, value);
  }
  return params;
}

export default async function MovimientosPage({
  searchParams,
}: MovimientosPageProps) {
  const session = await getCurrentSession();
  if (!session) redirect("/login");

  const params = toSearchParams(await searchParams);
  const defaults = createDefaultMovementListSearchParams();
  if (!params.get("from")) params.set("from", defaults.get("from")!);
  if (!params.get("to")) params.set("to", defaults.get("to")!);
  if (!params.get("status")) params.set("status", defaults.get("status")!);
  const parsed = parseMovementListFilters(params);
  const fallback = parseMovementListFilters(createDefaultMovementListSearchParams());
  if (!fallback.ok) throw new Error("Los filtros predeterminados de movimientos no son válidos.");
  const filters = parsed.ok ? parsed.value : fallback.value;
  const db = getDb();
  const [result, accounts, categories] = await Promise.all([
    listMovements(session.user.id, filters),
    db
      .select({ id: bankAccounts.id, name: bankAccounts.name, currency: bankAccounts.currency })
      .from(bankAccounts)
      .where(eq(bankAccounts.userId, session.user.id))
      .orderBy(asc(bankAccounts.name)),
    listUserCategories(session.user.id),
  ]);

  return (
    <MovimientosClient
      initial={{
        items: result.items.map((item) => ({
          ...item,
          occurredAt: item.occurredAt.toISOString(),
          cancelledAt: item.cancelledAt?.toISOString() ?? null,
        })),
        summary: result.summary,
        pagination: result.pagination,
      }}
      initialQuery={params.toString()}
      accounts={accounts}
      categories={categories.map(({ category, subcategories }) => ({
        id: category.id,
        kind: category.kind,
        name: category.name,
        subcategories: subcategories.map((subcategory) => ({
          id: subcategory.id,
          name: subcategory.name,
        })),
      }))}
    />
  );
}
