import { routing } from "@/i18n/routing";

const LOCALES: readonly string[] = routing.locales;

export function normalizePathname(pathname: string | null | undefined): string {
  if (!pathname) return "/";
  let p = pathname.split("?")[0]?.split("#")[0] ?? "/";
  try {
    p = decodeURIComponent(p);
  } catch {
    // keep raw path when decoding fails
  }
  p = p.replace(/\/{2,}/g, "/");
  if (!p.startsWith("/")) p = `/${p}`;
  if (p.length > 1) p = p.replace(/\/+$/, "");
  return p || "/";
}

export function stripLocalePrefix(pathname: string): string {
  const p = normalizePathname(pathname);
  const segments = p.split("/").filter(Boolean);
  if (segments.length > 0 && LOCALES.includes(segments[0] as string)) segments.shift();
  return segments.length === 0 ? "/" : `/${segments.join("/")}`;
}

export function isLocaleRoot(pathname: string): boolean {
  return stripLocalePrefix(pathname) === "/";
}

export function isRouteActive(
  currentPathname: string | null | undefined,
  href: string | null | undefined,
): boolean {
  if (!href) return false;
  const current = normalizePathname(currentPathname);
  const target = normalizePathname(href);
  if (current === target) return true;
  const currentStripped = stripLocalePrefix(current);
  const targetStripped = stripLocalePrefix(target);
  if (targetStripped === "/") return currentStripped === "/";
  return currentStripped === targetStripped || currentStripped.startsWith(`${targetStripped}/`);
}

export function activeLinkProps(active: boolean): { "aria-current": "page" | undefined } {
  return { "aria-current": active ? "page" : undefined };
}
