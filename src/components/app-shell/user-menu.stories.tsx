import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { UserMenu } from "./user-menu";

const meta = {
  title: "AppShell/UserMenu",
  component: UserMenu,
  parameters: {
    layout: "centered",
  },
  decorators: [
    (Story) => (
      <div className="min-h-[420px] bg-muted/30 p-12">
        <Story />
      </div>
    ),
  ],
  args: {
    email: "david@valora.app",
  },
  argTypes: {
    email: { control: "text" },
  },
} satisfies Meta<typeof UserMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Cerrado: Story = {
  name: "1. Cerrado",
};

export const ConNombreCompleto: Story = {
  name: "2. Email con nombre completo",
  args: { email: "maria.fernandez@valora.app" },
};

export const InicialesCorto: Story = {
  name: "3. Email con iniciales minimas",
  args: { email: "ab@valora.app" },
};
