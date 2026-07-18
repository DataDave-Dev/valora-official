"use client";

import { useMemo, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { cn } from "@/lib/utils";
import { deriveTitle } from "@/lib/app-shell/header-derive";
import {
  getAppShellHeaderConfig,
  subscribeAppShellHeaderConfig,
  type AppShellHeaderConfig,
} from "./app-shell-header-store";
import { UserMenu } from "./user-menu";

type AppShellHeaderProps = {
  user: { email: string; image?: string | null };
  onOpenDrawer: () => void;
};

export function AppShellHeader({ user, onOpenDrawer }: AppShellHeaderProps) {
  const pathname = usePathname() ?? "/";
  const viewConfig = useSyncExternalStore(
    subscribeAppShellHeaderConfig,
    getAppShellHeaderConfig,
    getServerSnapshot,
  );

  const fallbackTitle = useMemo(() => deriveTitle(pathname), [pathname]);
  const title = viewConfig?.title ?? fallbackTitle;

  return (
    <header
      data-testid="app-shell-header"
      className={cn(
        "sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-border/60 bg-background/80 px-4 backdrop-blur-md sm:gap-3 sm:px-6 lg:px-8",
      )}
    >
      <button
        type="button"
        onClick={onOpenDrawer}
        aria-label="Abrir menu de navegacion"
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground",
          "transition-colors duration-150",
          "hover:cursor-pointer hover:bg-muted/70 hover:text-foreground",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          "lg:hidden",
        )}
      >
        <Menu className="size-5" aria-hidden="true" />
      </button>

      <h1 className="min-w-0 flex-1 truncate text-sm font-semibold tracking-tight text-foreground sm:text-base">
        {title}
      </h1>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <UserMenu email={user.email} image={user.image} />
      </div>
    </header>
  );
}

function getServerSnapshot(): AppShellHeaderConfig | null {
  return null;
}
