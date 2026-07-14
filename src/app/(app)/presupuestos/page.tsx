import { PlaceholderView } from "@/components/app-shell/placeholder-view";

export default function PresupuestosPage() {
  return (
    <PlaceholderView
      title="Categorias de presupuesto"
      description="Aqui administraras las categorias y montos asignados a tu presupuesto. Vista placeholder dentro del shell autenticado."
      cta={{ label: "Nueva categoria", href: "#" }}
      highlights={[
        "Listado de categorias con monto asignado y consumido",
        "Edicion de topes mensuales y periodicidad",
        "Vista consolidada del presupuesto familiar",
      ]}
    />
  );
}
