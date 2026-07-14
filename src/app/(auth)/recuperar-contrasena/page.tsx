import type { Metadata } from "next";
import { RecuperarForm } from "./recuperar-form";
import { ResetPasswordForm } from "./reset-password-form";

export const metadata: Metadata = {
  title: "Recuperar contraseña",
};

type SearchParams = Promise<{
  paso?: string;
  token?: string;
  error?: string;
}>;

export default async function RecuperarContrasenaPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const isReset = params.paso === "reset";
  const token = params.token ?? "";
  const invalidToken = params.error === "INVALID_TOKEN";

  if (isReset) {
    return (
      <>
        <header className="space-y-1.5 text-center">
          <h1 className="text-2xl font-semibold">Restablecer contraseña</h1>
          <p className="text-sm text-muted-foreground">
            Ingresa tu nueva contraseña para acceder de nuevo
          </p>
        </header>
        <ResetPasswordForm
          token={token}
          invalidToken={invalidToken || token === ""}
        />
      </>
    );
  }

  return (
    <>
      <header className="space-y-1.5 text-center">
        <h1 className="text-2xl font-semibold">Recuperar contraseña</h1>
        <p className="text-sm text-muted-foreground">
          Ingresa tu email y te enviaremos un enlace para restablecer tu
          contraseña
        </p>
      </header>
      <RecuperarForm />
    </>
  );
}
