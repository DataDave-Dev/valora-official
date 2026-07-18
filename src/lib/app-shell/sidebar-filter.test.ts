import { describe, expect, it } from "vitest";
import {
  createSidebarAuth,
  defaultSidebarAuth,
} from "../sidebar-auth";
import {
  filterNavigation,
  isEntryVisible,
  isLeafVisible,
} from "../sidebar-filter";
import {
  isNavGroup,
  SIDEBAR_NAVIGATION,
  type NavEntry,
  type NavGroup,
  type NavLeaf,
  type NavLink,
} from "../sidebar-navigation";

describe("sidebar-auth", () => {
  it("defaultSidebarAuth siempre concede", () => {
    const auth = defaultSidebarAuth();
    expect(auth.hasPermission("cualquiera")).toBe(true);
    expect(auth.hasPlan("enterprise")).toBe(true);
  });

  it("createSidebarAuth respeta lista de permisos", () => {
    const auth = createSidebarAuth({ permissions: ["read", "write"] });
    expect(auth.hasPermission("read")).toBe(true);
    expect(auth.hasPermission("write")).toBe(true);
    expect(auth.hasPermission("admin")).toBe(false);
  });

  it("createSidebarAuth respeta rango de planes", () => {
    const free = createSidebarAuth({ plan: "free" });
    expect(free.hasPlan("free")).toBe(true);
    expect(free.hasPlan("pro")).toBe(false);
    expect(free.hasPlan("enterprise")).toBe(false);

    const pro = createSidebarAuth({ plan: "pro" });
    expect(pro.hasPlan("free")).toBe(true);
    expect(pro.hasPlan("pro")).toBe(true);
    expect(pro.hasPlan("enterprise")).toBe(false);

    const enterprise = createSidebarAuth({ plan: "enterprise" });
    expect(enterprise.hasPlan("enterprise")).toBe(true);
  });

  it("createSidebarAuth sin plan concede cualquier plan", () => {
    const auth = createSidebarAuth({});
    expect(auth.hasPlan("enterprise")).toBe(true);
  });
});

describe("sidebar-filter", () => {
  it("mantiene todos los entries visibles para auth permisivo", () => {
    const filtered = filterNavigation(SIDEBAR_NAVIGATION, defaultSidebarAuth());
    expect(filtered).toHaveLength(SIDEBAR_NAVIGATION.length);
  });

  it("oculta NavLink sin permiso", () => {
    const auth = createSidebarAuth({ permissions: [] });
    const restricted: NavLink = {
      id: "home",
      label: "Inicio",
      href: "/dashboard",
      iconKey: "home",
      requiredPermission: "admin",
    };
    expect(isEntryVisible(restricted, auth)).toBe(false);
  });

  it("muestra NavLink con permiso concedido", () => {
    const auth = createSidebarAuth({ permissions: ["admin"] });
    const restricted: NavLink = {
      id: "home",
      label: "Inicio",
      href: "/dashboard",
      iconKey: "home",
      requiredPermission: "admin",
    };
    expect(isEntryVisible(restricted, auth)).toBe(true);
  });

  it("oculta grupo cuando no tiene permiso aunque tenga hijos visibles", () => {
    const auth = createSidebarAuth({ permissions: [] });
    const group: NavGroup = {
      id: "reports",
      label: "Reportes",
      iconKey: "reports",
      requiredPermission: "reports:read",
      children: [
        { id: "reports-general", label: "General", href: "/reportes" },
      ],
    };
    expect(isEntryVisible(group, auth)).toBe(false);
  });

  it("oculta grupo sin hijos visibles (todos los hijos requieren permiso ausente)", () => {
    const auth = createSidebarAuth({ permissions: [] });
    const entries: NavEntry[] = [
      {
        id: "reports",
        label: "Reportes",
        iconKey: "reports",
        children: [
          {
            id: "reports-general",
            label: "General",
            href: "/reportes",
            requiredPermission: "reports:read",
          },
        ],
      },
    ];
    const filtered = filterNavigation(entries, auth);
    expect(filtered).toHaveLength(0);
  });

  it("filtra hijos individualmente dentro de un grupo visible", () => {
    const auth = createSidebarAuth({ permissions: ["reports:read"] });
    const entries: NavEntry[] = [
      {
        id: "reports",
        label: "Reportes",
        iconKey: "reports",
        children: [
          {
            id: "reports-general",
            label: "General",
            href: "/reportes",
            requiredPermission: "reports:read",
          },
          {
            id: "reports-movements",
            label: "Movimientos",
            href: "/reportes/movimientos",
            requiredPermission: "reports:pro",
          },
        ],
      },
    ];
    const filtered = filterNavigation(entries, auth);
    expect(filtered).toHaveLength(1);
    if (isNavGroup(filtered[0]!)) {
      expect(filtered[0].children).toHaveLength(1);
      expect(filtered[0].children[0]?.id).toBe("reports-general");
    }
  });

  it("filtra NavLink por plan requerido", () => {
    const auth = createSidebarAuth({ plan: "free" });
    const restricted: NavLink = {
      id: "home",
      label: "Inicio",
      href: "/dashboard",
      iconKey: "home",
      requiredPlan: "pro",
    };
    expect(isEntryVisible(restricted, auth)).toBe(false);
  });

  it("filtra leaf por plan requerido", () => {
    const auth = createSidebarAuth({ plan: "pro" });
    const leaf: NavLeaf = {
      id: "reports-movements",
      label: "X",
      href: "/x",
      requiredPlan: "enterprise",
    };
    expect(isLeafVisible(leaf, auth)).toBe(false);
  });

  it("filtra leaf por permiso requerido", () => {
    const auth = createSidebarAuth({ permissions: [] });
    const leaf: NavLeaf = {
      id: "reports-movements",
      label: "X",
      href: "/x",
      requiredPermission: "x:read",
    };
    expect(isLeafVisible(leaf, auth)).toBe(false);
  });

  it("entries sin requiredPermission ni requiredPlan siempre son visibles", () => {
    const auth = createSidebarAuth({ permissions: [] });
    const leaf: NavLeaf = {
      id: "reports-movements",
      label: "X",
      href: "/x",
    };
    expect(isLeafVisible(leaf, auth)).toBe(true);
  });

  it("filterNavigation soporta modelos con badge sin romper la estructura", () => {
    const auth = defaultSidebarAuth();
    const entries: NavEntry[] = [
      {
        id: "home",
        label: "Inicio",
        href: "/dashboard",
        iconKey: "home",
        badge: { value: 3, variant: "primary" },
      },
    ];
    const filtered = filterNavigation(entries, auth);
    expect(filtered).toHaveLength(1);
    if (!isNavGroup(filtered[0]!)) {
      expect(filtered[0].badge).toEqual({ value: 3, variant: "primary" });
    }
  });
});
