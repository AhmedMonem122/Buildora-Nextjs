"use client";
import { useAuth } from "@/providers/auth-provider";
import {
  PLATFORM_ADMIN_VIEW,
  PLATFORM_ADMIN_MANAGE,
  PLATFORM_CATALOG_MANAGE,
  PLATFORM_USERS_MANAGE,
  PLATFORM_VENDORS_MANAGE,
  PLATFORM_ORDERS_MANAGE,
  PLATFORM_PAYMENTS_MANAGE,
  PLATFORM_COUPONS_MANAGE,
  PLATFORM_SECURITY_MANAGE,
  SUPER_ADMIN_ROLE,
} from "@/types/domain";

/** Returns the permissions granted to the current user, or an empty array if unknown. */
export function usePermissions(): string[] {
  const { user } = useAuth();
  return user?.permissions ?? [];
}

/** Returns the platform roles assigned to the current user, or an empty array if unknown. */
export function usePlatformRoles(): string[] {
  const { user } = useAuth();
  return user?.platformRoles ?? [];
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

/** Returns true if the user has the given platform role. */
export function useHasRole(roleKey: string): boolean {
  const roles = usePlatformRoles();
  return roles.includes(roleKey);
}

/** Returns true if the user is a SUPER_ADMIN. */
export function useIsSuperAdmin(): boolean {
  return useHasRole(SUPER_ADMIN_ROLE);
}

export {
  PLATFORM_ADMIN_VIEW,
  PLATFORM_ADMIN_MANAGE,
  PLATFORM_CATALOG_MANAGE,
  PLATFORM_USERS_MANAGE,
  PLATFORM_VENDORS_MANAGE,
  PLATFORM_ORDERS_MANAGE,
  PLATFORM_PAYMENTS_MANAGE,
  PLATFORM_COUPONS_MANAGE,
  PLATFORM_SECURITY_MANAGE,
  SUPER_ADMIN_ROLE,
};
