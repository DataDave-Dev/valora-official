import { describe, expect, it, beforeEach } from "vitest";
import {
  getAppShellHeaderConfig,
  setAppShellHeaderConfig,
  subscribeAppShellHeaderConfig,
  type AppShellHeaderConfig,
} from "../app-shell-header-store";
import { deriveTitle } from "../../../lib/app-shell/header-derive";

describe("app-shell-header-store", () => {
  beforeEach(() => {
    setAppShellHeaderConfig(null);
  });

  it("starts with no config", () => {
    expect(getAppShellHeaderConfig()).toBeNull();
  });

  it("stores the latest config", () => {
    const config: AppShellHeaderConfig = { title: "Movimientos" };
    setAppShellHeaderConfig(config);
    expect(getAppShellHeaderConfig()).toEqual(config);
  });

  it("resets to null when set to null", () => {
    setAppShellHeaderConfig({ title: "X" });
    setAppShellHeaderConfig(null);
    expect(getAppShellHeaderConfig()).toBeNull();
  });

  it("does not notify listeners when config is identical by value", () => {
    setAppShellHeaderConfig({ title: "A" });
    let calls = 0;
    const unsubscribe = subscribeAppShellHeaderConfig(() => {
      calls += 1;
    });
    setAppShellHeaderConfig({ title: "A" });
    expect(calls).toBe(0);
    unsubscribe();
  });

  it("notifies listeners when title changes", () => {
    setAppShellHeaderConfig({ title: "A" });
    let calls = 0;
    const unsubscribe = subscribeAppShellHeaderConfig(() => {
      calls += 1;
    });
    setAppShellHeaderConfig({ title: "B" });
    expect(calls).toBe(1);
    unsubscribe();
  });

  it("notifies listeners when cta href changes", () => {
    setAppShellHeaderConfig({
      title: "A",
      cta: { label: "Nuevo", href: "/a" },
    });
    let calls = 0;
    const unsubscribe = subscribeAppShellHeaderConfig(() => {
      calls += 1;
    });
    setAppShellHeaderConfig({
      title: "A",
      cta: { label: "Nuevo", href: "/b" },
    });
    expect(calls).toBe(1);
    unsubscribe();
  });

  it("stops notifying after unsubscribe", () => {
    setAppShellHeaderConfig({ title: "A" });
    let calls = 0;
    const unsubscribe = subscribeAppShellHeaderConfig(() => {
      calls += 1;
    });
    unsubscribe();
    setAppShellHeaderConfig({ title: "B" });
    expect(calls).toBe(0);
  });
});

describe("deriveTitle", () => {
  it("returns the active leaf label when there is one", () => {
    expect(deriveTitle("/movimientos/cancelacion")).toBe("Cancelacion");
    expect(deriveTitle("/presupuestos/alertas")).toBe("Alertas");
    expect(deriveTitle("/configuracion/perfil")).toBe("Perfil");
  });

  it("returns Inicio for dashboard and root", () => {
    expect(deriveTitle("/dashboard")).toBe("Inicio");
    expect(deriveTitle("/")).toBe("Inicio");
  });

  it("falls back to Valora for unknown routes", () => {
    expect(deriveTitle("/ruta-que-no-existe")).toBe("Valora");
  });
});
