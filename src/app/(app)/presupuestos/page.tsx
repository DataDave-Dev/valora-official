import { redirect } from "next/navigation";

import { getCurrentSession } from "@/lib/auth/services/session";
import { currentBudgetMonth, parseBudgetMonthParam } from "@/lib/finance/domain/budget";
import {
  getBudgetForMonth,
  getPreviousMonthLimits,
  listBudgetableCategories,
} from "@/lib/finance/services/budgets";

import { PresupuestosClient } from "./presupuestos-client";

export const dynamic = "force-dynamic";

type PresupuestosPageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export default async function PresupuestosPage({ searchParams }: PresupuestosPageProps) {
  const session = await getCurrentSession();
  if (!session) redirect("/login");

  const params = (await searchParams) ?? {};
  const raw = typeof params.periodo === "string" ? params.periodo : null;

  // Un periodo mal escrito en la URL cae al mes en curso en vez de romper la vista.
  // La API sí lo rechaza, que es donde importa no adivinar.
  const parsed = parseBudgetMonthParam(raw);
  const month = parsed.ok ? parsed.value : currentBudgetMonth();

  // Leer nunca escribe: si el mes no tiene presupuesto se ofrece copiar el anterior.
  const budget = await getBudgetForMonth(session.user.id, month);
  const [categories, previous] = await Promise.all([
    listBudgetableCategories(session.user.id, month),
    budget ? Promise.resolve(null) : getPreviousMonthLimits(session.user.id, month),
  ]);

  return (
    <PresupuestosClient
      // Remontar al cambiar de mes evita sincronizar el estado local con un efecto.
      key={month.key}
      month={month.key}
      budget={budget}
      categories={categories}
      previous={previous}
    />
  );
}
