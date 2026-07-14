import { PlaceholderView } from "@/components/app-shell/placeholder-view";

export default function MetasCompletadasPage() {
  return (
    <PlaceholderView
      title="Metas completadas"
      description="Aqui veras el historial de metas que ya alcanzaste. Vista placeholder dentro del shell autenticado."
      highlights={[
        "Listado cronologico de metas cerradas",
        "Tiempo total desde la creacion hasta el cierre",
        "Resumen anual de metas cumplidas vs creadas",
      ]}
    />
  );
}
