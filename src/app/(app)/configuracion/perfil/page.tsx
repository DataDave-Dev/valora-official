import { PlaceholderView } from "@/components/app-shell/placeholder-view";

export default function ConfiguracionPerfilPage() {
  return (
    <PlaceholderView
      title="Perfil"
      description="Aqui gestionaras tu informacion personal visible dentro de la aplicacion. Vista placeholder dentro del shell autenticado."
      highlights={[
        "Nombre, apellido y datos de contacto",
        "Pais y moneda base de la cuenta",
        "Preferencias de privacidad",
      ]}
    />
  );
}
