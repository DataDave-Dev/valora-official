import { redirect } from "next/navigation";

import { getCurrentSession } from "@/lib/auth/services/session";
import { accountFiltersFromParams } from "@/lib/finance/client/account-filters";
import { listAccounts } from "@/lib/finance/services/accounts";

import { CuentasClient } from "./cuentas-client";

export const dynamic = "force-dynamic";

type CuentasPageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export default async function CuentasPage({ searchParams }: CuentasPageProps) {
  const session = await getCurrentSession();
  if (!session) redirect("/login");

  const params = (await searchParams) ?? {};
  const initialOpenCreate = params.nueva === "1";
  const accounts = await listAccounts(session.user.id, "all");

  // Los filtros llegan por la URL para que la primera pintura ya venga filtrada.
  const filterParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === "string") filterParams.set(key, value);
  }

  return (
    <CuentasClient
      accounts={accounts.map((account) => ({
        ...account,
        inactiveAt: account.inactiveAt?.toISOString() ?? null,
      }))}
      initialOpenCreate={initialOpenCreate}
      initialFilters={accountFiltersFromParams(filterParams)}
    />
  );
}
