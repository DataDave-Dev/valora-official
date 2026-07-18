export type NavItemId =
  | "home"
  | "movements"
  | "accounts"
  | "budgets"
  | "goals"
  | "reports"
  | "settings";

export type NavChildId =
  | "movements-register"
  | "movements-cancel"
  | "budgets-categories"
  | "budgets-alerts"
  | "goals-active"
  | "goals-completed"
  | "reports-general"
  | "reports-movements"
  | "reports-budgets"
  | "reports-goals"
  | "settings-profile"
  | "settings-account"
  | "settings-preferences";

export type NavPlan = "free" | "pro" | "enterprise";

export type NavBadge = {
  value: string | number;
  variant?: "neutral" | "primary" | "warning" | "destructive";
};

export type NavLeaf = {
  id: NavChildId;
  label: string;
  href: string;
  badge?: NavBadge;
  requiredPermission?: string;
  requiredPlan?: NavPlan;
};

export type NavGroup = {
  id: NavItemId;
  label: string;
  iconKey: NavIconKey;
  children: NavLeaf[];
  badge?: NavBadge;
  requiredPermission?: string;
  requiredPlan?: NavPlan;
};

export type NavLink = {
  id: NavItemId;
  label: string;
  href: string;
  iconKey: NavIconKey;
  badge?: NavBadge;
  requiredPermission?: string;
  requiredPlan?: NavPlan;
};

export type NavIconKey =
  | "home"
  | "movements"
  | "accounts"
  | "budgets"
  | "goals"
  | "reports"
  | "settings";

export type NavEntry = NavLink | NavGroup;

export function isNavGroup(entry: NavEntry): entry is NavGroup {
  return "children" in entry;
}

export const SIDEBAR_NAVIGATION: readonly NavEntry[] = [
  {
    id: "home",
    label: "Inicio",
    href: "/dashboard",
    iconKey: "home",
  },
  {
    id: "movements",
    label: "Movimientos",
    iconKey: "movements",
    children: [
      { id: "movements-register", label: "Registro", href: "/movimientos" },
      { id: "movements-cancel", label: "Cancelacion", href: "/movimientos/cancelacion" },
    ],
  },
  {
    id: "accounts",
    label: "Cuentas",
    href: "/cuentas",
    iconKey: "accounts",
  },
  {
    id: "budgets",
    label: "Presupuestos",
    iconKey: "budgets",
    children: [
      { id: "budgets-categories", label: "Categorias", href: "/presupuestos" },
      { id: "budgets-alerts", label: "Alertas", href: "/presupuestos/alertas" },
    ],
  },
  {
    id: "goals",
    label: "Metas",
    iconKey: "goals",
    children: [
      { id: "goals-active", label: "Activas", href: "/metas" },
      { id: "goals-completed", label: "Completadas", href: "/metas/completadas" },
    ],
  },
  {
    id: "reports",
    label: "Reportes",
    iconKey: "reports",
    children: [
      { id: "reports-general", label: "General", href: "/reportes" },
      { id: "reports-movements", label: "Movimientos", href: "/reportes/movimientos" },
      { id: "reports-budgets", label: "Presupuestos", href: "/reportes/presupuestos" },
      { id: "reports-goals", label: "Metas", href: "/reportes/metas" },
    ],
  },
  {
    id: "settings",
    label: "Configuracion",
    iconKey: "settings",
    children: [
      { id: "settings-profile", label: "Perfil", href: "/configuracion/perfil" },
      { id: "settings-account", label: "Cuenta", href: "/configuracion/cuenta" },
      { id: "settings-preferences", label: "Preferencias", href: "/configuracion/preferencias" },
    ],
  },
] as const;

export const PLAN_RANK: Record<NavPlan, number> = {
  free: 0,
  pro: 1,
  enterprise: 2,
};
