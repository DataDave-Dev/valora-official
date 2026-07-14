import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth/backend/services/session";
import { RegistrationWizard } from "./registration-wizard";

export const metadata: Metadata = {
  title: "Crear cuenta",
};

export default async function RegistroPage() {
  const session = await getCurrentSession();

  if (session) {
    if (session.user.preferencesCompleted || session.user.preferencesSkipped) {
      redirect("/wizard");
    }
    return (
      <>
        <header className="space-y-1.5 text-center">
          <h1 className="text-2xl font-semibold">Tu objetivo principal</h1>
          <p className="text-sm text-muted-foreground">
            Termina tu registro eligiendo un objetivo. Después, sigue con el
            wizard inicial.
          </p>
        </header>
        <RegistrationWizard initialStep="preferences" />
      </>
    );
  }

  return (
    <>
      <header className="space-y-1.5 text-center">
        <h1 className="text-2xl font-semibold">Crear cuenta</h1>
        <p className="text-sm text-muted-foreground">
          Empieza en dos pasos. Sin tarjeta, sin compromiso.
        </p>
      </header>
      <RegistrationWizard initialStep="auth" />
    </>
  );
}
