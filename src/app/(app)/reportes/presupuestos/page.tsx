import { PlaceholderView } from "@/components/app-shell/placeholder-view";

export default function ReportesPresupuestosPage() {
  return (
    <PlaceholderView
      title="Reporte de presupuestos"
      description="Aqui veras la ejecucion del presupuesto por categoria y periodo. Vista placeholder dentro del shell autenticado."
      cta={{ label: "Exportar", href: "#" }}
      highlights={[
        "Consumo vs asignado por categoria y subcategoria",
        "Proyeccion de cierre al final del periodo",
        "Alertas disparadas por categoria durante el periodo",
      ]}
    />
  );
}
