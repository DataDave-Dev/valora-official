import { AppShellView } from "@/components/app-shell/app-shell-view";

export default function DashboardPage() {
  return (
    <AppShellView
      title="Inicio"
      description="Placeholder del dashboard dentro del shell autenticado. Contenido funcional llega en una spec dedicada."
    >
      <section className="grid gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.7fr)]">
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-foreground">Area principal</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Esta vista ya usa layout autenticado comun y contrato de header reutilizable.
            Asi futuras rutas podran declarar titulo y CTA sin reconstruir shell.
          </p>
        </div>

        <div className="rounded-2xl border border-dashed border-border bg-muted/40 p-6">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-foreground">
            Estado
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Placeholder aislado del dashboard. Sin metricas ni modulos finales mezclados en esta fase.
          </p>
        </div>
      </section>
    </AppShellView>
  );
}
