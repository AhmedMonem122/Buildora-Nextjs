"use client";
import { usePathname } from "next/navigation";
import { isRouteActive, normalizePathname } from "@/lib/routing/active-route";

export function useActiveRoute(href: string): boolean {
  const pathname = usePathname();
  return isRouteActive(pathname, href);
}

export function useNormalizedPathname(): string {
  return normalizePathname(usePathname());
}

export { isRouteActive };
