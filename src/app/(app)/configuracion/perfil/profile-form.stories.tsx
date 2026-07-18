import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ProfileForm, type ProfileFormValues } from "./profile-form";

const base: ProfileFormValues = {
  firstName: "Maria",
  lastName: "Fernandez",
  image: null,
  email: "maria.fernandez@valora.app",
  baseCountry: "MX",
  baseCurrency: "MXN",
};

const meta = {
  title: "Configuracion/ProfileForm",
  component: ProfileForm,
  parameters: {
    layout: "fullscreen",
  },
  decorators: [
    (Story) => (
      <div className="min-h-screen bg-background p-8">
        <Story />
      </div>
    ),
  ],
  args: {
    initial: base,
    isSubmitting: false,
  },
} satisfies Meta<typeof ProfileForm>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PorDefecto: Story = {
  name: "1. Por defecto",
};

export const ConAvatar: Story = {
  name: "2. Con avatar",
  args: {
    initial: {
      ...base,
      image:
        "https://api.dicebear.com/9.x/initials/svg?seed=Maria%20Fernandez",
    },
  },
};

export const PerfilVacio: Story = {
  name: "3. Perfil vacio (usuario nuevo)",
  args: {
    initial: {
      firstName: "",
      lastName: "",
      image: null,
      email: "nuevo@valora.app",
      baseCountry: null,
      baseCurrency: null,
    },
  },
};

export const ConErrores: Story = {
  name: "4. Con errores de validacion",
  args: {
    initial: { ...base, firstName: "", lastName: "" },
    fieldErrors: [
      { field: "firstName", message: "El nombre es obligatorio." },
      { field: "lastName", message: "El apellido es obligatorio." },
    ],
  },
};

export const Guardando: Story = {
  name: "5. Guardando",
  args: { isSubmitting: true },
};
