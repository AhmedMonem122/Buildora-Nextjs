"use client";
import { useAuth } from "@/providers/auth-provider";

export const PLATFORM_ADMIN_VIEW = "platform.admin.view";
export const PLATFORM_ADMIN_MANAGE = "platform.admin.manage";
export const PLATFORM_CATALOG_MANAGE = "platform.catalog.manage";

/** Returns the permissions granted to the current user, or an empty array if unknown. */
export function usePermissions(): string[] {
  const { user } = useAuth();
  return user?.permissions ?? [];
}

/** Returns true if the user has all of the given permissions. */
export function usePermission(permissionKey: string): boolean {
  const permissions = usePermissions();
  return permissions.includes(permissionKey);
}

/** Returns true if the user has any of the given permissions. */
export function useAnyPermission(permissionKeys: string[]): boolean {
  const permissions = usePermissions();
  return permissionKeys.some((key) => permissions.includes(key));
}
