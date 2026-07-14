"use client";

import Link from "next/link";
import { useMemo } from "react";
import { DropdownMenu } from "radix-ui";
import { LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLogout } from "./use-logout";

type UserMenuProps = {
  email: string;
};

export function UserMenu({ email }: UserMenuProps) {
  const initials = useMemo(() => initialsFromEmail(email), [email]);
  const displayName = useMemo(() => displayNameFromEmail(email), [email]);
  const { logout, isPending } = useLogout();

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label="Abrir menu de usuario"
          className={cn(
            "flex size-8 items-center justify-center rounded-full",
            "transition-opacity duration-150",
            "hover:cursor-pointer hover:opacity-80",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          )}
        >
          <span
            aria-hidden="true"
            className="flex size-8 items-center justify-center rounded-full bg-gradient-to-br from-primary to-primary/70 text-[11px] font-semibold text-primary-foreground ring-1 ring-inset ring-primary/20"
          >
            {initials}
          </span>
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className={cn(
            "z-50 min-w-[180px] overflow-hidden rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-md",
            "data-[state=open]:animate-in data-[state=closed]:animate-out",
            "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
            "data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95",
            "data-[side=bottom]:slide-in-from-top-2",
          )}
        >
          <div className="px-2.5 py-1.5">
            <p className="truncate text-xs font-medium text-foreground">
              {displayName}
            </p>
            <p className="truncate text-[11px] text-muted-foreground">{email}</p>
          </div>

          <DropdownMenu.Separator className="my-1 h-px bg-border" />

          <DropdownMenu.Item asChild>
            <Link
              href="/configuracion/perfil"
              className={cn(
                "block cursor-pointer rounded-md px-2.5 py-1.5 text-sm text-foreground outline-none",
                "data-[highlighted]:bg-muted/70",
              )}
            >
              Perfil
            </Link>
          </DropdownMenu.Item>

          <DropdownMenu.Item asChild>
            <Link
              href="/configuracion/preferencias"
              className={cn(
                "block cursor-pointer rounded-md px-2.5 py-1.5 text-sm text-foreground outline-none",
                "data-[highlighted]:bg-muted/70",
              )}
            >
              Ajustes
            </Link>
          </DropdownMenu.Item>

          <DropdownMenu.Separator className="my-1 h-px bg-border" />

          <DropdownMenu.Item
            onSelect={(event) => {
              event.preventDefault();
              logout();
            }}
            disabled={isPending}
            className={cn(
              "flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-destructive outline-none",
              "data-[highlighted]:bg-destructive/10",
              "data-[disabled]:pointer-events-none data-[disabled]:opacity-60",
            )}
          >
            <LogOut className="size-3.5" aria-hidden="true" />
            Cerrar sesion
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

function initialsFromEmail(email: string): string {
  const local = email.split("@")[0] ?? "";
  const cleaned = local.replace(/[^a-zA-Z]/g, "");
  return (cleaned.slice(0, 2) || "VA").toUpperCase();
}

function displayNameFromEmail(email: string): string {
  const local = email.split("@")[0] ?? "";
  if (!local) return "Usuario";
  return local.charAt(0).toUpperCase() + local.slice(1);
}
