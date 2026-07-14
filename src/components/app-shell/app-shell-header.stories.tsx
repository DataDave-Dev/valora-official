import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { AppShellHeader } from "./app-shell-header";
import { useViewHeader } from "./use-view-header";
import type { AppShellHeaderCta } from "./app-shell-header-store";

const meta = {
  title: "AppShell/AppShellHeader",
  component: AppShellHeader,
  parameters: {
    layout: "fullscreen",
  },
  decorators: [
    (Story) => (
      <div className="min-h-[140px] bg-muted/30">
        <Story />
      </div>
    ),
  ],
  args: {
    user: { email: "david@valora.app" },
    onOpenDrawer: () => {},
  },
  argTypes: {
    user: { control: "object" },
    onOpenDrawer: { action: "open-drawer" },
  },
} satisfies Meta<typeof AppShellHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

const stateFromPath = (pathname: string) => ({
  nextjs: { navigation: { pathname } },
});

type WithConfigProps = React.ComponentProps<typeof AppShellHeader> & {
  title: string;
  cta?: AppShellHeaderCta;
};

function WithConfig({ title, cta, ...headerProps }: WithConfigProps) {
  useViewHeader({ title, cta });
  return <AppShellHeader {...headerProps} />;
}

export const InicioDesktop: Story = {
  name: "1. Inicio (desktop, con CTA)",
  parameters: {
    ...stateFromPath("/dashboard"),
    viewport: { defaultViewport: "desktop" },
  },
  render: (args) => (
    <WithConfig
      {...args}
      title="Inicio"
      cta={{ label: "Nueva operacion", href: "#" }}
    />
  ),
};

export const SubrutaActiva: Story = {
  name: "2. Subruta activa (sin CTA)",
  parameters: {
    ...stateFromPath("/movimientos/cancelacion"),
    viewport: { defaultViewport: "desktop" },
  },
  render: (args) => <WithConfig {...args} title="Cancelacion" />,
};

export const SinConfiguracion: Story = {
  name: "3. Vista sin useViewHeader (fallback por ruta)",
  parameters: {
    ...stateFromPath("/presupuestos/alertas"),
    viewport: { defaultViewport: "desktop" },
  },
  render: (args) => <AppShellHeader {...args} />,
};

export const Mobile: Story = {
  name: "4. Mobile (hamburguesa visible, CTA oculto)",
  parameters: {
    ...stateFromPath("/dashboard"),
    viewport: { defaultViewport: "mobile1" },
  },
  render: (args) => (
    <WithConfig
      {...args}
      title="Inicio"
      cta={{ label: "Nueva operacion", href: "#" }}
    />
  ),
};
