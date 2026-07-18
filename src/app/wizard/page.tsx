import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth/services/session";
import { getWizardStateByUserId } from "@/lib/finance/services/wizard";
import { ensureUserCatalog } from "@/lib/finance/services/catalog";
import { FinancialWizard } from "./financial-wizard";

export const dynamic = "force-dynamic";

export default async function WizardPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/login");
  }

  if (session.destination !== "/wizard") {
    redirect(session.destination);
  }

  const [wizardState] = await Promise.all([
    getWizardStateByUserId(session.user.id),
    ensureUserCatalog(session.user.id),
  ]);

  return (
    <FinancialWizard
      initialState={wizardState}
      baseCurrency={session.user.baseCurrency}
    />
  );
}
