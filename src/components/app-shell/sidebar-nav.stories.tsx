import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { SidebarNav } from "./sidebar-nav";

const meta = {
  title: "AppShell/SidebarNav",
  component: SidebarNav,
  parameters: {
    layout: "fullscreen",
  },
  decorators: [
    (Story) => (
      <div className="min-h-dvh bg-muted/30 p-6">
        <div className="mx-auto grid min-h-[calc(100dvh-3rem)] w-full max-w-[1200px] grid-cols-1 lg:grid-cols-[280px_minmax(0,1fr)]">
          <aside className="rounded-2xl border border-border bg-background/95 shadow-sm">
            <div className="flex h-full flex-col px-4 py-5 sm:px-6">
              <div className="flex flex-1 flex-col">
                <Story />
              </div>
            </div>
          </aside>
          <div className="hidden rounded-2xl border border-dashed border-border bg-card/40 p-8 lg:block">
            <p className="text-sm font-medium text-muted-foreground">
              Columna de contenido reservada para contexto visual. El sidebar
              se monta a la izquierda exactamente como en el shell real.
            </p>
          </div>
        </div>
      </div>
    ),
  ],
  args: {
    user: { email: "david@valora.app" },
    isCollapsed: false,
  },
  argTypes: {
    user: { control: "object" },
    isCollapsed: { control: "boolean" },
  },
} satisfies Meta<typeof SidebarNav>;

export default meta;
type Story = StoryObj<typeof meta>;

const stateFromPath = (pathname: string) => ({
  nextjs: { navigation: { pathname } },
});

export const Inicio: Story = {
  name: "1. Inicio (root)",
  parameters: stateFromPath("/dashboard"),
};

export const MovimientosRegistro: Story = {
  name: "2. Movimientos > Registro",
  parameters: stateFromPath("/movimientos"),
};

export const MovimientosCancelacionDeepLink: Story = {
  name: "3. Deep link: /movimientos/cancelacion",
  parameters: stateFromPath("/movimientos/cancelacion"),
};

export const PresupuestosAlertas: Story = {
  name: "4. Presupuestos > Alertas",
  parameters: stateFromPath("/presupuestos/alertas"),
};

export const MetasCompletadas: Story = {
  name: "5. Metas > Completadas",
  parameters: stateFromPath("/metas/completadas"),
};

export const ReportesGeneral: Story = {
  name: "6. Reportes > General",
  parameters: stateFromPath("/reportes"),
};

export const ReportesMovimientos: Story = {
  name: "7. Reportes > Movimientos",
  parameters: stateFromPath("/reportes/movimientos"),
};

export const ReportesMetas: Story = {
  name: "8. Reportes > Metas",
  parameters: stateFromPath("/reportes/metas"),
};

export const ConfiguracionPerfil: Story = {
  name: "9. Configuracion > Perfil",
  parameters: stateFromPath("/configuracion/perfil"),
};

export const SinMatch: Story = {
  name: "10. Sin match (ruta no registrada)",
  parameters: stateFromPath("/ruta-inexistente"),
};

const collapsedDecorator = [
  (Story: () => React.ReactNode) => (
    <div className="min-h-dvh bg-muted/30 p-6">
      <div className="mx-auto grid min-h-[calc(100dvh-3rem)] w-full max-w-[1200px] grid-cols-1 lg:grid-cols-[64px_minmax(0,1fr)]">
        <aside className="rounded-2xl border border-border bg-background/95 shadow-sm">
          <div className="flex h-full flex-col px-2 py-5">
            <div className="flex flex-1 flex-col">
              <Story />
            </div>
          </div>
        </aside>
        <div className="hidden rounded-2xl border border-dashed border-border bg-card/40 p-8 lg:block">
          <p className="text-sm font-medium text-muted-foreground">
            Vista colapsada: solo iconos centrados, sin etiquetas, sin
            submenus, sin texto de sesion. Pasa el mouse por encima para ver
            la expansion animada.
          </p>
        </div>
      </div>
    </div>
  ),
];

export const ColapsadoInicio: Story = {
  name: "11. Colapsado: Inicio",
  args: { isCollapsed: true },
  decorators: collapsedDecorator,
  parameters: stateFromPath("/dashboard"),
};

export const ColapsadoConHijoActivo: Story = {
  name: "12. Colapsado: hijo activo visible (preserva estado)",
  args: { isCollapsed: true },
  decorators: collapsedDecorator,
  parameters: stateFromPath("/movimientos/cancelacion"),
};

export const ColapsadoSinMatch: Story = {
  name: "13. Colapsado: ruta no registrada",
  args: { isCollapsed: true },
  decorators: collapsedDecorator,
  parameters: stateFromPath("/ruta-inexistente"),
};
