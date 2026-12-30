"use client";
import * as React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter, usePathname } from "next/navigation";
import { toast } from "sonner";
import { usersApi, authApi } from "@/lib/api/auth";
import { tokenStore, SESSION_EXPIRED_EVENT } from "@/lib/auth/token-store";
import { clearSessionSideEffects, hasAuthenticatedHint, refreshSession } from "@/lib/api/client";
import type { PublicUser } from "@/types/domain";
import { SUPER_ADMIN_ROLE } from "@/types/domain";

interface AuthContextValue {
  user: PublicUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  logoutAll: () => Promise<void>;
  refetchUser: () => void;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();
  const [version, setVersion] = React.useState(0);
  void version;

  React.useEffect(() => tokenStore.subscribe(() => setVersion((v) => v + 1)), []);

  // On mount in cookie mode: recover CSRF then refresh silently (access token is memory-only).
  const bootstrap = useQuery({
    queryKey: ["auth", "bootstrap"],
    queryFn: async () => {
      if (!tokenStore.accessToken) {
        // No session hint cookie means this is an anonymous visitor: skip the
        // silent refresh so we don't spend the API's refresh rate limit.
        if (!hasAuthenticatedHint()) return null;
        try {
          await refreshSession();
        } catch {
          return null;
        }
      }
      return usersApi.me();
    },
    retry: false,
    staleTime: 60_000,
  });

  // Role-aware redirect after login / session restoration.
  React.useEffect(() => {
    const user = bootstrap.data?.user ?? null;
    if (!user || bootstrap.isPending) return;

    const roles = user.platformRoles ?? [];
    const isSuperAdmin = roles.includes(SUPER_ADMIN_ROLE);

    // Only redirect when on a login/register page, not when already on a dashboard.
    const isAuthPage = pathname.includes("/login") || pathname.includes("/register");
    const locale = pathname.split("/")[1] === "ar" ? "ar" : "en";

    if (isSuperAdmin && isAuthPage) {
      router.replace(`/${locale}/admin/dashboard`);
      return;
    }
  }, [bootstrap.data, bootstrap.isPending, pathname, router]);

  React.useEffect(() => {
    const onExpired = () => {
      queryClient.setQueryData(["auth", "bootstrap"], null);
      queryClient.removeQueries({ queryKey: ["me"] });
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, [queryClient]);

  const value: AuthContextValue = {
    user: bootstrap.data?.user ?? null,
    isAuthenticated: Boolean(bootstrap.data?.user),
    isLoading: bootstrap.isPending,
    refetchUser: () => void bootstrap.refetch(),
    login: async (email, password) => {
      const res = await authApi.login(email, password);
      queryClient.setQueryData(["auth", "bootstrap"], { user: res.user });
      await bootstrap.refetch();

      const user = res.user;
      const roles = user.platformRoles ?? [];
      const locale = pathname.split("/")[1] === "ar" ? "ar" : "en";
      if (roles.includes(SUPER_ADMIN_ROLE)) {
        router.replace(`/${locale}/admin/dashboard`);
        return;
      }
      // Return the buyer to the page that required login, but only for same-site paths.
      const next = typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("next");
      const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : null;
      router.replace(safeNext ?? `/${locale}`);
    },
    logout: async () => {
      await authApi.logout();
      clearSessionSideEffects();
      queryClient.clear();
      router.refresh();
    },
    logoutAll: async () => {
      await authApi.logoutAll();
      clearSessionSideEffects();
      queryClient.clear();
      router.refresh();
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function handleApiError(error: unknown, fallback?: string): string {
  const msg =
    error && typeof error === "object" && "message" in error
      ? String((error as { message: string }).message)
      : (fallback ?? "Request failed.");
  toast.error(msg);
  return msg;
}

