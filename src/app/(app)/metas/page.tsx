import { PlaceholderView } from "@/components/app-shell/placeholder-view";

export default function MetasPage() {
  return (
    <PlaceholderView
      title="Metas activas"
      description="Aqui veras las metas financieras en curso y su progreso. Vista placeholder dentro del shell autenticado."
      cta={{ label: "Nueva meta", href: "#" }}
      highlights={[
        "Tarjetas de meta con barra de progreso y monto restante",
        "Aportes parciales con fecha y nota",
        "Fecha objetivo y ritmo recomendado de ahorro",
      ]}
    />
  );
}
