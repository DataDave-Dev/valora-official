import Link from "next/link";

export default function WizardPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background p-6">
      <div className="w-full max-w-md space-y-6 rounded-xl border border-border bg-card p-8 text-card-foreground shadow-lg">
        <header className="space-y-1.5 text-center">
          <h1 className="text-2xl font-semibold">Configura tu cuenta</h1>
          <p className="text-sm text-muted-foreground">
            Te guiaremos paso a paso para activar tu cuenta
          </p>
        </header>
        <p className="rounded-lg border border-dashed border-border bg-muted/40 p-4 text-sm text-muted-foreground">
          Este flujo se implementara en una spec dedicada. Placeholder de
          primer acceso.
        </p>
        <div className="flex flex-col gap-2 text-center text-sm">
          <Link
            href="/dashboard"
            className="font-medium text-foreground hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:rounded-sm"
          >
            Ir al dashboard
          </Link>
          <Link
            href="/login"
            className="text-muted-foreground hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:rounded-sm"
          >
            Cerrar sesion
          </Link>
        </div>
      </div>
    </main>
  );
}
