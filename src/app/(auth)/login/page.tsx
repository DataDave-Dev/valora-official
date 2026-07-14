import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Iniciar sesión",
};

type SearchParams = Promise<{ recuperado?: string }>;

export default async function LoginPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const { recuperado } = await searchParams;
  const confirmation = recuperado === "1";

  return (
    <>
      <header className="space-y-2 text-center">
        <h1 className="text-2xl font-semibold">Iniciar sesión</h1>
        <p className="text-sm text-muted-foreground">
          Ingresa tus credenciales para acceder
        </p>
      </header>
      <LoginForm confirmation={confirmation} />
    </>
  );
}
