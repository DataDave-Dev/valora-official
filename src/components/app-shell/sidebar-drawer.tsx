"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { SidebarNav } from "@/components/app-shell/sidebar-nav";
import type { SidebarAuth } from "@/lib/app-shell/sidebar-auth";

type SidebarDrawerProps = {
  user: { email: string; image?: string | null };
  isOpen: boolean;
  onClose: () => void;
  auth?: SidebarAuth;
};

export function SidebarDrawer({ user, isOpen, onClose, auth }: SidebarDrawerProps) {
  const pathname = usePathname();
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = original;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    closeButtonRef.current?.focus();
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) onClose();
    // Re-run only on pathname change so opening the drawer does not immediately close it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  return (
    <div
      aria-hidden={!isOpen}
      className={cn(
        "fixed inset-0 z-50 lg:hidden",
        isOpen ? "pointer-events-auto" : "pointer-events-none",
      )}
    >
      <div
        onClick={onClose}
        className={cn(
          "absolute inset-0 bg-foreground/40 backdrop-blur-sm transition-opacity duration-200 ease-out motion-reduce:duration-0",
          isOpen ? "opacity-100" : "opacity-0",
        )}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Navegacion principal"
        className={cn(
          "relative flex h-full w-[280px] max-w-[85vw] flex-col bg-background shadow-xl transition-transform duration-200 ease-out motion-reduce:duration-0",
          isOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex justify-end px-4 pt-4 sm:px-6">
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Cerrar menu de navegacion"
            className="flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:cursor-pointer hover:bg-muted/70 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        <div className="flex flex-1 flex-col px-4 sm:px-6">
          <SidebarNav user={user} auth={auth} />
        </div>
      </div>
    </div>
  );
}
