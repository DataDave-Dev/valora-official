import {
  isNavGroup,
  SIDEBAR_NAVIGATION,
  type NavChildId,
  type NavEntry,
  type NavGroup,
  type NavItemId,
  type NavLeaf,
} from "./sidebar-navigation";

export type ResolvedActive = {
  groupId: NavItemId | null;
  leafId: NavChildId | null;
  group: NavGroup | null;
  leaf: NavLeaf | null;
};

export function findLeafByHref(href: string): {
  group: NavGroup;
  leaf: NavLeaf;
} | null {
  for (const entry of SIDEBAR_NAVIGATION) {
    if (!isNavGroup(entry)) continue;
    const leaf = entry.children.find((c) => c.href === href);
    if (leaf) return { group: entry, leaf };
  }
  return null;
}

export function findLinkByHref(href: string): NavEntry | null {
  for (const entry of SIDEBAR_NAVIGATION) {
    if (!isNavGroup(entry) && entry.href === href) return entry;
  }
  return null;
}

export function resolveActiveByPath(pathname: string): ResolvedActive {
  let bestGroup: NavGroup | null = null;
  let bestLeaf: NavLeaf | null = null;
  let bestLength = -1;

  for (const entry of SIDEBAR_NAVIGATION) {
    if (isNavGroup(entry)) {
      for (const leaf of entry.children) {
        if (isPathMatch(pathname, leaf.href) && leaf.href.length > bestLength) {
          bestGroup = entry;
          bestLeaf = leaf;
          bestLength = leaf.href.length;
        }
      }
      continue;
    }
    if (isPathMatch(pathname, entry.href) && entry.href.length > bestLength) {
      bestGroup = null;
      bestLeaf = null;
      bestLength = entry.href.length;
    }
  }

  if (bestLeaf && bestGroup) {
    return {
      groupId: bestGroup.id,
      leafId: bestLeaf.id,
      group: bestGroup,
      leaf: bestLeaf,
    };
  }

  return { groupId: null, leafId: null, group: null, leaf: null };
}

function isPathMatch(pathname: string, href: string): boolean {
  if (pathname === href) return true;
  if (href === "/dashboard") return pathname === "/" || pathname === "/dashboard";
  return pathname.startsWith(`${href}/`);
}

export function isPathActive(pathname: string, href: string): boolean {
  return isPathMatch(pathname, href);
}
