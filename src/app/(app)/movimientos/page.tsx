import { PlaceholderView } from "@/components/app-shell/placeholder-view";

export default function MovimientosPage() {
  return (
    <PlaceholderView
      title="Registro de movimientos"
      description="Aqui veras el registro completo de ingresos y gastos. Vista placeholder dentro del shell autenticado."
      cta={{ label: "Nuevo movimiento", href: "#" }}
      highlights={[
        "Listado cronologico con filtros por fecha, cuenta y categoria",
        "Acciones rapidas para editar, duplicar o cancelar",
        "Resumen agregado del periodo seleccionado",
      ]}
    />
  );
}
