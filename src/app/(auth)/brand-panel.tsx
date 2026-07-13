import { BrandMark } from "./brand-mark";

export function BrandPanel() {
  return (
    <aside className="relative hidden md:flex flex-col justify-between overflow-hidden bg-primary p-10 text-primary-foreground lg:p-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
      >
        <span className="select-none text-[26rem] font-semibold leading-none text-primary-foreground/5 xl:text-[34rem]">
          V
        </span>
      </div>
      <div className="relative z-10 flex items-center gap-2.5">
        <BrandMark className="size-6" />
        <span className="text-xl font-semibold tracking-tight">Valora</span>
      </div>
      <div className="relative z-10 max-w-md space-y-4">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-primary-foreground/70">
          Tu plataforma de confianza
        </p>
        <h2 className="text-4xl font-semibold tracking-tight leading-[1.05] lg:text-5xl">
          Inicia sesion para continuar.
        </h2>
      </div>
      <div className="relative z-10 text-xs text-primary-foreground/60">
        © {new Date().getFullYear()} Valora
      </div>
    </aside>
  );
}
