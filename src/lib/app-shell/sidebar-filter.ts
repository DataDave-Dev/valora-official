import type { SidebarAuth } from "./sidebar-auth";
import {
  isNavGroup,
  type NavEntry,
  type NavGroup,
  type NavLeaf,
  type NavLink,
} from "./sidebar-navigation";

export function isEntryVisible(entry: NavLink | NavGroup, auth: SidebarAuth): boolean {
  if (entry.requiredPermission && !auth.hasPermission(entry.requiredPermission)) {
    return false;
  }
  if (entry.requiredPlan && !auth.hasPlan(entry.requiredPlan)) {
    return false;
  }
  return true;
}

export function isLeafVisible(leaf: NavLeaf, auth: SidebarAuth): boolean {
  if (leaf.requiredPermission && !auth.hasPermission(leaf.requiredPermission)) {
    return false;
  }
  if (leaf.requiredPlan && !auth.hasPlan(leaf.requiredPlan)) {
    return false;
  }
  return true;
}

export function filterNavigation(
  entries: readonly NavEntry[],
  auth: SidebarAuth,
): NavEntry[] {
  const out: NavEntry[] = [];
  for (const entry of entries) {
    if (!isEntryVisible(entry, auth)) continue;
    if (!isNavGroup(entry)) {
      out.push(entry);
      continue;
    }
    const visibleChildren = entry.children.filter((child) => isLeafVisible(child, auth));
    if (visibleChildren.length === 0) continue;
    out.push({ ...entry, children: visibleChildren });
  }
  return out;
}
