import { PlaceholderView } from "@/components/app-shell/placeholder-view";

export default function PresupuestosAlertasPage() {
  return (
    <PlaceholderView
      title="Alertas de presupuesto"
      description="Aqui veras las alertas activas cuando una categoria se acerque o supere su tope. Vista placeholder dentro del shell autenticado."
      highlights={[
        "Alertas clasificadas por severidad (preventiva, critica)",
        "Reglas configurables por categoria y umbral",
        "Resumen semanal de alertas disparadas",
      ]}
    />
  );
}
