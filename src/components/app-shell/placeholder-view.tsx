"use client";

import type { ReactNode } from "react";
import { AppShellView } from "./app-shell-view";
import type { AppShellHeaderCta } from "./app-shell-header-store";

export type PlaceholderViewProps = {
  title: string;
  description: string;
  cta?: AppShellHeaderCta;
  highlights?: string[];
  children?: ReactNode;
};

export function PlaceholderView({
  title,
  description,
  cta,
  highlights,
  children,
}: PlaceholderViewProps) {
  return (
    <AppShellView title={title} description={description} cta={cta}>
      <section className="rounded-2xl border border-dashed border-border bg-card/40 p-6 shadow-sm sm:p-8">
        <header className="mb-4 flex items-center gap-2">
          <span className="inline-flex h-2 w-2 rounded-full bg-yellow-500/80" aria-hidden="true" />
          <h2 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Vista placeholder
          </h2>
        </header>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Esta vista forma parte del shell autenticado y mantiene el contrato
          del header global, pero su contenido funcional aun no esta
          implementado. La spec correspondiente llega en una iteracion
          posterior.
        </p>

        {highlights && highlights.length > 0 ? (
          <ul className="mt-5 grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
            {highlights.map((highlight) => (
              <li
                key={highlight}
                className="flex items-start gap-2 rounded-lg border border-border/60 bg-background/70 px-3 py-2"
              >
                <span
                  aria-hidden="true"
                  className="mt-1.5 inline-block size-1.5 shrink-0 rounded-full bg-primary/60"
                />
                <span>{highlight}</span>
              </li>
            ))}
          </ul>
        ) : null}

        {children}
      </section>
    </AppShellView>
  );
}
