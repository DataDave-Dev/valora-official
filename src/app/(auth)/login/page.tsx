import { LoginForm } from "./login-form";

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
      <header className="space-y-1.5 text-center">
        <h1 className="text-2xl font-semibold">Iniciar sesion</h1>
        <p className="text-sm text-muted-foreground">
          Ingresa tus credenciales para acceder
        </p>
      </header>
      <LoginForm confirmation={confirmation} />
    </>
  );
}
