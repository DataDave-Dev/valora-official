import { redirect } from "next/navigation";

import { getCurrentSession } from "@/lib/auth/services/session";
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

  return (
    <CuentasClient
      accounts={accounts.map((account) => ({
        ...account,
        inactiveAt: account.inactiveAt?.toISOString() ?? null,
      }))}
      initialOpenCreate={initialOpenCreate}
    />
  );
}
