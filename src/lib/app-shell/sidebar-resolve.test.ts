import { describe, expect, it } from "vitest";
import {
  SIDEBAR_NAVIGATION,
  isNavGroup,
} from "../sidebar-navigation";
import {
  findLeafByHref,
  isPathActive,
  resolveActiveByPath,
} from "../sidebar-resolve";

describe("sidebar-navigation", () => {
  it("expone Inicio como enlace directo y los demas como grupos con hijos", () => {
    const [home, ...rest] = SIDEBAR_NAVIGATION;

    expect(home).toBeDefined();
    expect(isNavGroup(home!)).toBe(false);
    if (!isNavGroup(home!)) {
      expect(home!.href).toBe("/dashboard");
    }

    for (const entry of rest) {
      expect(isNavGroup(entry)).toBe(true);
    }
  });

  it("incluye la estructura v1 exacta declarada en la spec", () => {
    const findGroup = (id: string) =>
      SIDEBAR_NAVIGATION.find((e) => e.id === id);

    const movements = findGroup("movements");
    expect(isNavGroup(movements!)).toBe(true);
    if (isNavGroup(movements!)) {
      expect(movements!.children.map((c) => c.id)).toEqual([
        "movements-register",
        "movements-cancel",
      ]);
    }

    const budgets = findGroup("budgets");
    expect(isNavGroup(budgets!)).toBe(true);
    if (isNavGroup(budgets!)) {
      expect(budgets!.children.map((c) => c.id)).toEqual([
        "budgets-categories",
        "budgets-alerts",
      ]);
    }

    const goals = findGroup("goals");
    expect(isNavGroup(goals!)).toBe(true);
    if (isNavGroup(goals!)) {
      expect(goals!.children.map((c) => c.id)).toEqual([
        "goals-active",
        "goals-completed",
      ]);
    }

    const reports = findGroup("reports");
    expect(isNavGroup(reports!)).toBe(true);
    if (isNavGroup(reports!)) {
      expect(reports!.children.map((c) => c.id)).toEqual([
        "reports-general",
        "reports-movements",
        "reports-budgets",
        "reports-goals",
      ]);
    }

    const settings = findGroup("settings");
    expect(isNavGroup(settings!)).toBe(true);
    if (isNavGroup(settings!)) {
      expect(settings!.children.map((c) => c.id)).toEqual([
        "settings-profile",
        "settings-account",
        "settings-preferences",
      ]);
    }
  });
});

describe("sidebar-resolve", () => {
  it("encuentra un hijo por su href", () => {
    const result = findLeafByHref("/movimientos/cancelacion");
    expect(result?.group.id).toBe("movements");
    expect(result?.leaf.id).toBe("movements-cancel");
  });

  it("resuelve la ruta activa a grupo e hijo correctos", () => {
    const active = resolveActiveByPath("/movimientos/cancelacion");
    expect(active.groupId).toBe("movements");
    expect(active.leafId).toBe("movements-cancel");
    expect(active.group?.id).toBe("movements");
    expect(active.leaf?.id).toBe("movements-cancel");
  });

  it("resuelve Inicio sin grupo cuando se navega al dashboard", () => {
    const active = resolveActiveByPath("/dashboard");
    expect(active.groupId).toBeNull();
    expect(active.leafId).toBeNull();
  });

  it("resuelve Inicio cuando la ruta es la raiz", () => {
    const active = resolveActiveByPath("/");
    expect(active.groupId).toBeNull();
    expect(active.leafId).toBeNull();
  });

  it("resuelve subrutas de un hijo al padre correspondiente", () => {
    const active = resolveActiveByPath("/configuracion/perfil/detalles");
    expect(active.groupId).toBe("settings");
    expect(active.leafId).toBe("settings-profile");
  });

  it("devuelve sin activo cuando la ruta no existe en el modelo", () => {
    const active = resolveActiveByPath("/ruta-inexistente");
    expect(active.groupId).toBeNull();
    expect(active.leafId).toBeNull();
    expect(active.group).toBeNull();
    expect(active.leaf).toBeNull();
  });

  it("isPathActive detecta match exacto y de prefijo", () => {
    expect(isPathActive("/dashboard", "/dashboard")).toBe(true);
    expect(isPathActive("/", "/dashboard")).toBe(true);
    expect(isPathActive("/movimientos/cancelacion", "/movimientos")).toBe(true);
    expect(isPathActive("/movimiento", "/movimientos")).toBe(false);
    expect(isPathActive("/configuracion", "/configuracion/perfil")).toBe(false);
  });
});
