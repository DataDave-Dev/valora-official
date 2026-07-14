import { PlaceholderView } from "@/components/app-shell/placeholder-view";

export default function ConfiguracionPreferenciasPage() {
  return (
    <PlaceholderView
      title="Preferencias"
      description="Aqui configuraras idioma, zona horaria y notificaciones de la aplicacion. Vista placeholder dentro del shell autenticado."
      highlights={[
        "Idioma de la interfaz y formato regional",
        "Preferencias de notificaciones por email y push",
        "Tema visual de la aplicacion",
      ]}
    />
  );
}
