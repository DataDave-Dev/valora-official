"use client";

import { usePathname } from "next/navigation";
import { BrandMark } from "@/components/brand-mark";

const HEADLINES: Record<string, string> = {
  "/login": "Inicia sesión para continuar.",
  "/registro": "Crea tu cuenta y empieza hoy.",
  "/recuperar-contrasena": "Recupera el acceso a tu cuenta.",
};

const DEFAULT_HEADLINE = "Inicia sesión para continuar.";

export function BrandPanel() {
  const pathname = usePathname();
  const key = Object.keys(HEADLINES).find((p) => pathname.startsWith(p));
  const headline = key ? HEADLINES[key] : DEFAULT_HEADLINE;

  return (
    <aside className="relative hidden md:flex flex-col justify-between overflow-hidden bg-primary p-10 text-primary-foreground lg:p-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
      >
        <BrandMark className="w-[80%] max-w-[34rem] text-primary-foreground/5" />
      </div>
      <div className="relative z-10 flex items-center gap-2.5">
        <BrandMark className="size-6" />
        <span className="text-xl font-semibold tracking-tight">Valora</span>
      </div>
      <div className="relative z-10 max-w-md space-y-4 animate-in fade-in-0 slide-in-from-left-6 duration-700 ease-out">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-primary-foreground/70">
          Tu plataforma de confianza
        </p>
        <h2
          key={headline}
          className="text-4xl font-semibold tracking-tight leading-[1.05] lg:text-5xl animate-in fade-in-0 slide-in-from-bottom-3 duration-500 ease-out"
        >
          {headline}
        </h2>
      </div>
      <div className="relative z-10 text-xs text-primary-foreground/60">
        © {new Date().getFullYear()} Valora
      </div>
    </aside>
  );
}
