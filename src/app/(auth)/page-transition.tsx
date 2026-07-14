"use client";

import { usePathname } from "next/navigation";

// Keyed on pathname so each navigation remounts the subtree and replays the
// entrance animation. Also fires on first mount.
export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div
      key={pathname}
      className="space-y-6 animate-in fade-in-0 slide-in-from-bottom-4 duration-500 ease-out"
    >
      {children}
    </div>
  );
}
