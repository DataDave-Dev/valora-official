"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  ChevronDown,
  CircleDollarSign,
  Goal,
  Home,
  Landmark,
  Settings as SettingsIcon,
  Wallet,
} from "lucide-react";
import { cn, firstName } from "@/lib/utils";
import { BrandMark } from "@/components/brand-mark";
import { LogoutButton } from "@/components/app-shell/logout-button";
import { UserAvatar } from "./user-avatar";
import {
  SIDEBAR_NAVIGATION,
  isNavGroup,
  type NavBadge,
  type NavGroup,
  type NavIconKey,
  type NavItemId,
  type NavLeaf,
  type NavLink,
} from "@/lib/app-shell/sidebar-navigation";
import { resolveActiveByPath } from "@/lib/app-shell/sidebar-resolve";
import { filterNavigation } from "@/lib/app-shell/sidebar-filter";
import { defaultSidebarAuth, type SidebarAuth } from "@/lib/app-shell/sidebar-auth";

const ICONS: Record<NavIconKey, typeof Home> = {
  home: Home,
  movements: Wallet,
  accounts: Landmark,
  budgets: CircleDollarSign,
  goals: Goal,
  reports: BarChart3,
  settings: SettingsIcon,
};

type SidebarNavProps = {
  user: { email: string; image?: string | null };
  isCollapsed?: boolean;
  auth?: SidebarAuth;
};

function initialsFromEmail(email: string): string {
  const local = email.split("@")[0] ?? "";
  const cleaned = local.replace(/[^a-zA-Z]/g, "");
  return (cleaned.slice(0, 2) || "VA").toUpperCase();
}

function displayNameFromEmail(email: string): string {
  const local = email.split("@")[0] ?? "";
  if (!local) return "Usuario";
  const capitalized = local.charAt(0).toUpperCase() + local.slice(1);
  return firstName(capitalized) || "Usuario";
}

export function SidebarNav({ user, isCollapsed = false, auth }: SidebarNavProps) {
  const pathname = usePathname() ?? "/";
  const active = useMemo(() => resolveActiveByPath(pathname), [pathname]);
  const [manualOpenId, setManualOpenId] = useState<NavItemId | null>(null);
  const [lastPathname, setLastPathname] = useState(pathname);

  const resolvedAuth = auth ?? defaultSidebarAuth();
  const visibleEntries = useMemo(
    () => filterNavigation(SIDEBAR_NAVIGATION, resolvedAuth),
    [resolvedAuth],
  );

  // Manual toggle gana sobre el grupo activo: sin esto, estando en una vista
  // cuyo grupo esta activo (p. ej. Configuracion) no se podia expandir otro
  // grupo (p. ej. Movimientos) para navegar. null = seguir al grupo activo.
  const openId = manualOpenId ?? active.groupId;

  const handleToggle = useCallback((id: NavItemId) => {
    setManualOpenId((current) => (current === id ? null : id));
  }, []);

  // Al cambiar de ruta, volver a seguir al grupo activo (limpia toggles viejos).
  if (lastPathname !== pathname) {
    setLastPathname(pathname);
    if (manualOpenId !== null) setManualOpenId(null);
  }

  const initials = useMemo(() => initialsFromEmail(user.email), [user.email]);
  const displayName = useMemo(
    () => displayNameFromEmail(user.email),
    [user.email],
  );

  return (
    <nav
      aria-label="Navegacion principal"
      data-collapsed={isCollapsed || undefined}
      className="flex flex-1 flex-col"
    >
      <div
        className={cn(
          "mb-3 flex items-center border-b border-border/60 pb-4",
          isCollapsed ? "justify-center" : "gap-2.5",
        )}
      >
        <BrandMark
          className={cn(
            "shrink-0 text-primary",
            isCollapsed ? "size-6" : "size-6",
          )}
        />
        {!isCollapsed ? (
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold tracking-tight text-foreground">
              Valora
            </p>
            <p className="truncate text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground/80">
              Panel de Navegacion
            </p>
          </div>
        ) : null}
      </div>

      <ul className="flex flex-1 flex-col gap-0.5">
        {visibleEntries.map((entry) => {
          if (!isNavGroup(entry)) {
            const isActive = pathname === entry.href;
            const Icon = ICONS[entry.iconKey];
            return (
              <li key={entry.id}>
                <Link
                  href={entry.href}
                  aria-current={isActive ? "page" : undefined}
                  data-active={isActive || undefined}
                  title={isCollapsed ? entry.label : undefined}
                  className={cn(
                    "group relative flex items-center gap-3 rounded-lg py-2 text-sm font-medium tracking-tight",
                    isCollapsed ? "justify-center px-1" : "px-3",
                    "cursor-pointer text-muted-foreground transition-colors duration-150",
                    "hover:bg-muted/70 hover:text-foreground",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                    isActive &&
                      "bg-primary/10 font-semibold text-primary",
                  )}
                >
                  <Icon
                    className={cn(
                      "size-[18px] shrink-0 transition-colors duration-150",
                      isActive
                        ? "text-primary"
                        : "text-muted-foreground group-hover:text-foreground",
                    )}
                    aria-hidden="true"
                  />
                  {!isCollapsed ? (
                    <>
                      <span className="flex-1 truncate">{entry.label}</span>
                      {entry.badge ? (
                        <NavBadgePill badge={entry.badge} />
                      ) : null}
                    </>
                  ) : null}
                </Link>
              </li>
            );
          }

          return (
            <SidebarGroup
              key={entry.id}
              group={entry}
              isOpen={openId === entry.id}
              activeLeafId={active.groupId === entry.id ? active.leafId : null}
              onToggle={handleToggle}
              isCollapsed={isCollapsed}
            />
          );
        })}
      </ul>

      <div
        className={cn(
          "sticky bottom-0 z-10 mt-auto border-t border-border bg-muted/40 pt-4 pb-1 backdrop-blur-sm",
          isCollapsed ? "px-1" : "px-4",
        )}
      >
        {isCollapsed ? (
          <div
            className="flex items-center justify-center"
            title={displayName}
          >
            <UserAvatar
              image={user.image}
              initials={initials}
              className="size-8 text-[11px]"
            />
          </div>
        ) : (
          <Link
            href="/configuracion/perfil"
            className={cn(
              "group/session relative flex items-center gap-2.5 rounded-lg px-2 py-1.5",
              "transition-colors duration-150 hover:bg-muted/70",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
            )}
          >
            <span className="relative shrink-0">
              <UserAvatar
                image={user.image}
                initials={initials}
                className="size-8 text-[11px]"
              />
              <span
                aria-hidden="true"
                className="absolute -bottom-0.5 -right-0.5 size-2 rounded-full bg-emerald-500 ring-2 ring-sidebar"
              />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-foreground">
                {displayName}
              </p>
              <p className="flex items-center gap-1 truncate text-[11px] text-muted-foreground">
                Sesion activa
              </p>
            </div>
            <LogoutButton className="opacity-70 transition-opacity duration-150 group-hover/session:opacity-100" />
          </Link>
        )}
      </div>
    </nav>
  );
}

function NavBadgePill({ badge }: { badge: NavBadge }) {
  const styles =
    badge.variant === "destructive"
      ? "bg-destructive/10 text-destructive"
      : badge.variant === "warning"
        ? "bg-yellow-500/10 text-yellow-700 dark:text-yellow-300"
        : badge.variant === "primary"
          ? "bg-primary/10 text-primary"
          : "bg-muted text-muted-foreground";

  return (
    <span
      className={cn(
        "ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-semibold tabular-nums",
        styles,
      )}
    >
      {badge.value}
    </span>
  );
}

type SidebarGroupProps = {
  group: NavGroup;
  isOpen: boolean;
  activeLeafId: string | null;
  onToggle: (id: NavItemId) => void;
  isCollapsed: boolean;
};

function SidebarGroup({
  group,
  isOpen,
  activeLeafId,
  onToggle,
  isCollapsed,
}: SidebarGroupProps) {
  const Icon = ICONS[group.iconKey];
  const hasActiveChild = activeLeafId !== null;
  const buttonId = `sidebar-group-${group.id}`;
  const regionId = `sidebar-group-${group.id}-region`;

  return (
    <li>
      <button
        type="button"
        id={buttonId}
        aria-expanded={isOpen}
        aria-controls={regionId}
        onClick={() => onToggle(group.id)}
        title={isCollapsed ? group.label : undefined}
        data-active-parent={hasActiveChild || undefined}
        data-open={isOpen || undefined}
        className={cn(
          "group flex w-full cursor-pointer items-center gap-3 rounded-lg py-2 text-sm font-medium tracking-tight",
          isCollapsed ? "justify-center px-1" : "px-3",
          "text-foreground/80 transition-colors duration-150",
          "hover:bg-muted/70 hover:text-foreground",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          hasActiveChild && "bg-muted/80 text-foreground",
        )}
      >
        <Icon
          className={cn(
            "size-[18px] shrink-0 transition-colors duration-150",
            hasActiveChild
              ? "text-primary"
              : "text-muted-foreground group-hover:text-foreground",
          )}
          aria-hidden="true"
        />
        {!isCollapsed ? (
          <>
            <span className="flex-1 text-left">{group.label}</span>
            {group.badge ? <NavBadgePill badge={group.badge} /> : null}
            <ChevronDown
              className={cn(
                "size-4 shrink-0 text-muted-foreground transition-all duration-200 ease-out motion-reduce:duration-0",
                "group-hover:text-foreground",
                isOpen && "rotate-180 text-foreground",
              )}
              aria-hidden="true"
            />
          </>
        ) : null}
      </button>

      {!isCollapsed ? (
        <div
          id={regionId}
          role="region"
          aria-labelledby={buttonId}
          inert={!isOpen}
          aria-hidden={!isOpen}
          className={cn(
            "grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:duration-0",
            isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
          )}
        >
          <div className="overflow-hidden">
            <ul
              className={cn(
                "mt-1 flex flex-col gap-0.5 border-l pl-3 transition-colors duration-150",
                "ml-[19px]",
                hasActiveChild ? "border-primary/40" : "border-border/70",
              )}
            >
              {group.children.map((leaf) => {
                const isLeafActive = leaf.id === activeLeafId;
                return (
                  <li key={leaf.id} className="relative">
                    <Link
                      href={leaf.href}
                      aria-current={isLeafActive ? "page" : undefined}
                      tabIndex={isOpen ? 0 : -1}
                      data-active={isLeafActive || undefined}
                      className={cn(
                        "flex cursor-pointer items-center gap-2 rounded-md px-3 py-1.5 text-[13px] tracking-tight transition-colors duration-150",
                        "text-muted-foreground",
                        "hover:bg-muted/60 hover:text-foreground",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                        isLeafActive &&
                          "bg-primary/10 font-semibold text-primary",
                      )}
                    >
                      <span className="flex-1 truncate">{leaf.label}</span>
                      {leaf.badge ? <NavBadgePill badge={leaf.badge} /> : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      ) : null}
    </li>
  );
}

export type { NavLink, NavLeaf };
