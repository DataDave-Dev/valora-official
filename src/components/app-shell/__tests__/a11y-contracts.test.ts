import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const SIDEBAR_NAV = resolve(
  __dirname,
  "../sidebar-nav.tsx",
);
const SIDEBAR_DRAWER = resolve(
  __dirname,
  "../sidebar-drawer.tsx",
);
const APP_SHELL_HEADER = resolve(
  __dirname,
  "../app-shell-header.tsx",
);
const USER_MENU = resolve(
  __dirname,
  "../user-menu.tsx",
);
const AUTHENTICATED_SHELL = resolve(
  __dirname,
  "../authenticated-shell.tsx",
);

function read(file: string): string {
  return readFileSync(file, "utf8");
}

describe("a11y: sidebar-nav", () => {
  const source = read(SIDEBAR_NAV);

  it("declara aria-label en el <nav> principal", () => {
    expect(source).toMatch(/aria-label="Navegacion principal"/);
  });

  it("marca el link activo con aria-current=page", () => {
    expect(source).toMatch(/aria-current=\{isActive \? "page" : undefined\}/);
  });

  it("los toggles de grupo exponen aria-expanded y aria-controls", () => {
    expect(source).toMatch(/aria-expanded=\{isOpen\}/);
    expect(source).toMatch(/aria-controls=\{regionId\}/);
  });

  it("el submenu expone role=region y aria-labelledby", () => {
    expect(source).toMatch(/role="region"/);
    expect(source).toMatch(/aria-labelledby=\{buttonId\}/);
  });

  it("los links del submenu heredan aria-current=page", () => {
    const matches = source.match(/aria-current=\{isLeafActive \? "page" : undefined\}/g);
    expect(matches).not.toBeNull();
  });

  it("todos los controles interactivos tienen foco visible", () => {
    const focusRingCount = (source.match(/focus-visible:ring-2/g) ?? []).length;
    expect(focusRingCount).toBeGreaterThanOrEqual(3);
  });

  it("los items colapsados exponen title como fallback accesible", () => {
    expect(source).toMatch(/title=\{isCollapsed \? entry\.label : undefined\}/);
  });
});

describe("a11y: sidebar-drawer", () => {
  const source = read(SIDEBAR_DRAWER);

  it("expone role=dialog y aria-modal=true", () => {
    expect(source).toMatch(/role="dialog"/);
    expect(source).toMatch(/aria-modal="true"/);
  });

  it("expone aria-label en el dialog", () => {
    expect(source).toMatch(/aria-label="Navegacion principal"/);
  });

  it("el boton de cierre tiene aria-label", () => {
    expect(source).toMatch(/aria-label="Cerrar menu de navegacion"/);
  });

  it("cierra con tecla Escape", () => {
    expect(source).toMatch(/if \(event\.key === "Escape"\) onClose\(\)/);
  });

  it("mueve foco al boton de cierre al abrir", () => {
    expect(source).toMatch(/closeButtonRef\.current\?\.focus\(\)/);
  });
});

describe("a11y: app-shell-header", () => {
  const source = read(APP_SHELL_HEADER);

  it("el boton hamburguesa tiene aria-label", () => {
    expect(source).toMatch(/aria-label="Abrir menu de navegacion"/);
  });

  it("hamburguesa solo visible en mobile (lg:hidden)", () => {
    expect(source).toMatch(/lg:hidden/);
  });

  it("el titulo usa h1 como landmark semantico", () => {
    expect(source).toMatch(/<h1[^>]*>/);
  });
});

describe("a11y: user-menu", () => {
  const source = read(USER_MENU);

  it("el trigger del dropdown tiene aria-label", () => {
    expect(source).toMatch(/aria-label="Abrir menu de usuario"/);
  });

  it("usa DropdownMenu de Radix con Content align=end", () => {
    expect(source).toMatch(/<DropdownMenu\.Root>/);
    expect(source).toMatch(/<DropdownMenu\.Content/);
    expect(source).toMatch(/align="end"/);
  });

  it("los items de menu envuelven <Link> para navegacion accesible", () => {
    expect(source).toMatch(/<DropdownMenu\.Item asChild>/);
    expect(source).toMatch(/href="\/configuracion\/perfil"/);
    expect(source).toMatch(/href="\/configuracion\/preferencias"/);
  });

  it("Cerrar sesion usa onSelect con preventDefault para evitar navegacion", () => {
    expect(source).toMatch(/onSelect=\{\(event\) => \{[\s\S]*event\.preventDefault\(\)/);
  });
});

describe("a11y: authenticated-shell", () => {
  const source = read(AUTHENTICATED_SHELL);

  it("el aside desktop expone aria-label", () => {
    expect(source).toMatch(/aria-label="Navegacion principal colapsable"/);
  });
});

describe("a11y: deep-link contract (sidebar auto-open parent)", () => {
  it("wiring: openId cae a active.groupId para auto-abrir el padre en deep-link", () => {
    const sidebarSource = read(SIDEBAR_NAV);
    // Manual toggle gana; con manualOpenId=null (deep-link fresco) cae al grupo
    // activo, auto-abriendo el padre. Al cambiar de ruta se limpia el toggle.
    expect(sidebarSource).toMatch(
      /const openId = manualOpenId \?\? active\.groupId;/,
    );
    expect(sidebarSource).toMatch(/setLastPathname\(pathname\)/);
  });
});
