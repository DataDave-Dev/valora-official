import { resolveActiveByPath } from "./sidebar-resolve";

export function deriveTitle(pathname: string): string {
  const active = resolveActiveByPath(pathname);
  if (active.leaf) return active.leaf.label;
  if (pathname === "/" || pathname === "/dashboard") return "Inicio";
  return "Valora";
}
