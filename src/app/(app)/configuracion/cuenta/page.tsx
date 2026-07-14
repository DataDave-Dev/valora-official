import { PlaceholderView } from "@/components/app-shell/placeholder-view";

export default function ConfiguracionCuentaPage() {
  return (
    <PlaceholderView
      title="Cuenta"
      description="Aqui gestionaras credenciales, sesiones activas y dispositivos conectados. Vista placeholder dentro del shell autenticado."
      highlights={[
        "Cambio de contrasena con verificacion",
        "Listado de sesiones activas con ubicacion y dispositivo",
        "Cierre de sesion remoto en dispositivos no reconocidos",
      ]}
    />
  );
}
