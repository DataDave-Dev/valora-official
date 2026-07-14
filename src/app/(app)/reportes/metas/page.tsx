import { PlaceholderView } from "@/components/app-shell/placeholder-view";

export default function ReportesMetasPage() {
  return (
    <PlaceholderView
      title="Reporte de metas"
      description="Aqui veras el avance consolidado de tus metas de ahorro. Vista placeholder dentro del shell autenticado."
      cta={{ label: "Exportar", href: "#" }}
      highlights={[
        "Progreso por meta con ritmo de aporte vs objetivo",
        "Proyeccion de fecha de cumplimiento",
        "Comparativa de metas activas vs completadas",
      ]}
    />
  );
}
