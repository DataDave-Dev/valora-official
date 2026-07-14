import { PlaceholderView } from "@/components/app-shell/placeholder-view";

export default function ReportesMovimientosPage() {
  return (
    <PlaceholderView
      title="Reporte de movimientos"
      description="Aqui veras el detalle de movimientos agrupado por cuenta, categoria y periodo. Vista placeholder dentro del shell autenticado."
      cta={{ label: "Exportar", href: "#" }}
      highlights={[
        "Filtros combinados por cuenta, categoria y rango de fechas",
        "Totales agregados y desglose por subcategoria",
        "Series temporales comparables entre periodos",
      ]}
    />
  );
}
