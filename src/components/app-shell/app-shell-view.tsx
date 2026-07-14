"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useViewHeader } from "./use-view-header";
import type { AppShellHeaderConfig } from "./app-shell-header-store";

export type AppShellViewProps = {
  title: string;
  description?: string;
  cta?: AppShellHeaderConfig["cta"];
  children: ReactNode;
};

export function AppShellView({
  title,
  description,
  cta,
  children,
}: AppShellViewProps) {
  useViewHeader({ title, cta });

  return (
    <div className="flex flex-col gap-6">
      {description ? (
        <p
          className={cn(
            "max-w-3xl text-sm leading-relaxed text-muted-foreground",
          )}
        >
          {description}
        </p>
      ) : null}
      {children}
    </div>
  );
}
