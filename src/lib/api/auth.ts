import { apiGet, apiPost, apiPatch, apiDelete, markAuthenticatedHint, clearSessionSideEffects } from "./client";
import { tokenStore as store } from "@/lib/auth/token-store";
import type { LoginResponse, PublicUser } from "@/types/domain";

export const authApi = {
  async login(email: string, password: string): Promise<LoginResponse> {
    const data = await apiPost<LoginResponse>("/auth/login", { email, password });
    store.setSession(data.accessToken, data.csrfToken ?? null, data.refreshToken ?? null, data.expiresIn);
    markAuthenticatedHint();
    return data;
  },
  register: (input: { email: string; firstName: string; lastName: string; password: string }) =>
    apiPost<{ user: PublicUser }>("/auth/register", input),
  verifyEmail: (token: string) => apiPost<{ verified: boolean }>("/auth/verify-email", { token }),
  resendVerification: (email: string) => apiPost<{ message: string }>("/auth/resend-verification", { email }),
  forgotPassword: (email: string) => apiPost<{ message: string }>("/auth/forgot-password", { email }),
  resetPassword: (email: string, token: string, newPassword: string) =>
    apiPost<{ message: string }>("/auth/reset-password", { email, token, newPassword }),
  csrf: () => apiGet<{ csrfToken: string }>("/auth/csrf"),
  async logout(): Promise<void> {
    try {
      await apiPost("/auth/logout", {});
    } finally {
      clearSessionSideEffects();
    }
  },
  async logoutAll(): Promise<void> {
    try {
      await apiPost("/auth/logout-all", {});
    } finally {
      clearSessionSideEffects();
    }
  },
};

export const usersApi = {
  me: () => apiGet<{ user: PublicUser }>("/users/me"),
  update: (input: { firstName: string; lastName: string; phone?: string | null; avatarUrl?: string | null }) =>
    apiPatch<PublicUser>("/users/me", input),
  deactivate: (currentPassword: string) => apiDelete<unknown>("/users/me", { currentPassword }),
  changePassword: (currentPassword: string, newPassword: string) =>
    apiPatch<unknown>("/users/me/password", { currentPassword, newPassword }),
};

export { store as tokenStore };
