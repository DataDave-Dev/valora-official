"use client";

import { LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLogout } from "./use-logout";

type LogoutButtonProps = {
  className?: string;
};

export function LogoutButton({ className }: LogoutButtonProps) {
  const { logout, isPending } = useLogout();

  return (
    <button
      type="button"
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        logout();
      }}
      disabled={isPending}
      aria-label="Cerrar sesion"
      title="Cerrar sesion"
      className={cn(
        "relative z-10 flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted-foreground",
        "transition-colors duration-150",
        "hover:bg-destructive/10 hover:text-destructive",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "disabled:pointer-events-none disabled:opacity-60",
        isPending && "text-destructive",
        className,
      )}
    >
      <LogOut
        className={cn("size-4", isPending && "animate-pulse")}
        aria-hidden="true"
      />
    </button>
  );
}
