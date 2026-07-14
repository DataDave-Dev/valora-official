import { PlaceholderView } from "@/components/app-shell/placeholder-view";

export default function ReportesPage() {
  return (
    <PlaceholderView
      title="Reporte general"
      description="Aqui veras una vista consolidada de tus finanzas con los principales indicadores. Vista placeholder dentro del shell autenticado."
      cta={{ label: "Exportar", href: "#" }}
      highlights={[
        "Resumen de ingresos, gastos y ahorro del periodo",
        "Comparativa contra el periodo anterior",
        "Acceso directo a los reportes por fuente de datos",
      ]}
    />
  );
}
