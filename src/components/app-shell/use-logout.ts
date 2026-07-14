"use client";

import { useTransition } from "react";

export function useLogout() {
  const [isPending, startTransition] = useTransition();

  function logout() {
    startTransition(() => {
      void (async () => {
        try {
          await fetch("/api/auth/logout", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
          });
        } catch {
          // ignore - the navigation below is the source of truth
        }
        window.location.assign("/login");
      })();
    });
  }

  return { logout, isPending };
}
