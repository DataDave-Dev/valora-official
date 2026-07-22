"use client";

import { useCallback, useMemo, useState } from "react";
import { SidebarNav } from "@/components/app-shell/sidebar-nav";
import { SidebarDrawer } from "@/components/app-shell/sidebar-drawer";
import { AppShellHeader } from "@/components/app-shell/app-shell-header";
import { defaultSidebarAuth, type SidebarAuth } from "@/lib/app-shell/sidebar-auth";
import { cn } from "@/lib/utils";

type AuthenticatedShellProps = {
  user: {
    email: string;
    image?: string | null;
  };
  auth?: SidebarAuth;
  children: React.ReactNode;
};

const SIDEBAR_COLLAPSED_WIDTH = "w-16";
const SIDEBAR_EXPANDED_WIDTH = "lg:w-[280px]";

export function AuthenticatedShell({ user, auth, children }: AuthenticatedShellProps) {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isSidebarHovered, setIsSidebarHovered] = useState(false);

  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);

  const resolvedAuth = useMemo(() => auth ?? defaultSidebarAuth(), [auth]);

  return (
    <div className="min-h-dvh bg-muted/30 text-foreground">
      <div className="mx-auto grid min-h-dvh w-full max-w-[1600px] grid-cols-1 lg:grid-cols-[auto_minmax(0,1fr)]">
        {/* Hover/focus expand is decorative: nav stays reachable collapsed. */}
        {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
        <aside
          onMouseEnter={() => setIsSidebarHovered(true)}
          onMouseLeave={() => setIsSidebarHovered(false)}
          onFocusCapture={() => setIsSidebarHovered(true)}
          onBlurCapture={() => setIsSidebarHovered(false)}
          data-collapsed={!isSidebarHovered || undefined}
          aria-label="Navegacion principal colapsable"
          className={cn(
            "hidden self-start border-r border-border bg-background/95 transition-[width] duration-200 ease-out motion-reduce:duration-0 lg:sticky lg:top-0 lg:block lg:h-dvh",
            isSidebarHovered ? SIDEBAR_EXPANDED_WIDTH : SIDEBAR_COLLAPSED_WIDTH,
          )}
        >
          <div
            className={cn(
              "flex h-full flex-col overflow-y-auto py-5",
              isSidebarHovered ? "px-4 sm:px-6" : "px-2",
            )}
          >
            <div className="flex flex-1 flex-col">
              <SidebarNav
                user={user}
                isCollapsed={!isSidebarHovered}
                auth={resolvedAuth}
              />
            </div>
          </div>
        </aside>

        <div className="flex min-h-dvh min-w-0 flex-col">
          <AppShellHeader user={user} onOpenDrawer={openDrawer} />
          <main className="flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
            {children}
          </main>
        </div>
      </div>

      <SidebarDrawer
        user={user}
        isOpen={isDrawerOpen}
        onClose={closeDrawer}
        auth={resolvedAuth}
      />
    </div>
  );
}
