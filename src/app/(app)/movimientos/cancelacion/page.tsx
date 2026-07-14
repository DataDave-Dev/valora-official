import { PlaceholderView } from "@/components/app-shell/placeholder-view";

export default function MovimientosCancelacionPage() {
  return (
    <PlaceholderView
      title="Cancelacion de movimientos"
      description="Aqui podras cancelar o anular movimientos ya registrados. Vista placeholder dentro del shell autenticado."
      highlights={[
        "Busqueda de movimientos candidatos a cancelar",
        "Motivo de cancelacion obligatorio para trazabilidad",
        "Confirmacion con resumen de impacto en saldos",
      ]}
    />
  );
}
