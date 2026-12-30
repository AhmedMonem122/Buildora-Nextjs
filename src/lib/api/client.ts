import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import { ApiError, type ApiFailure } from "./errors";
import { API_BASE_URL, API_UPSTREAM_URL } from "@/lib/env";
import { tokenStore, SESSION_EXPIRED_EVENT } from "@/lib/auth/token-store";
import type { RefreshResponse } from "@/types/domain";

const SKIP_REFRESH = ["/auth/login", "/auth/refresh", "/auth/csrf", "/auth/register", "/auth/forgot-password", "/auth/reset-password", "/auth/verify-email"];

export const http = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20_000,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

let refreshPromise: Promise<string> | null = null;

async function recoverCsrf(): Promise<string | null> {
  try {
    const res = await axios.get(`${API_BASE_URL}/auth/csrf`, { withCredentials: true, timeout: 15_000 });
    const token = res.data?.data?.csrfToken as string | undefined;
    if (token) tokenStore.set({ csrfToken: token });
    return token ?? null;
  } catch {
    return null;
  }
}

/** Single-flight refresh: concurrent 401s share one rotation. Cookie mode sends no body; body mode sends the in-memory token. Never loops. */
export function refreshSession(): Promise<string> {
  if (refreshPromise) return refreshPromise;
  refreshPromise = (async () => {
    try {
      let csrf = tokenStore.csrfToken;
      if (!csrf) csrf = await recoverCsrf();
      const body = tokenStore.get().refreshToken ? { refreshToken: tokenStore.get().refreshToken } : {};
      const res = await axios.post(`${API_BASE_URL}/auth/refresh`, body, {
        withCredentials: true,
        timeout: 15_000,
        headers: csrf ? { "X-CSRF-Token": csrf } : undefined,
      });
      const data = res.data?.data as RefreshResponse | undefined;
      if (!data?.accessToken) throw new Error("refresh failed");
      tokenStore.setSession(data.accessToken, data.csrfToken ?? csrf, data.refreshToken ?? undefined, data.expiresIn);
      return data.accessToken;
    } finally {
      refreshPromise = null;
    }
  })();
  return refreshPromise;
}

export function clearSessionSideEffects() {
  tokenStore.clear();
  if (typeof document !== "undefined") {
    document.cookie = "buildora_auth_hint=; path=/; max-age=0; SameSite=Lax";
  }
}

export function markAuthenticatedHint() {
  if (typeof document !== "undefined") {
    document.cookie = "buildora_auth_hint=1; path=/; max-age=2592000; SameSite=Lax";
  }
}

/**
 * Non-credential hint cookie set after login. Anonymous visitors have no hint,
 * so the auth bootstrap skips the silent refresh (avoids 401 noise and
 * unnecessary pressure on the API's refresh rate limit).
 */
export function hasAuthenticatedHint(): boolean {
  if (typeof document === "undefined") return false;
  return document.cookie.split("; ").includes("buildora_auth_hint=1");
}

http.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = tokenStore.accessToken;
  if (token) config.headers.set("Authorization", `Bearer ${token}`);
  const csrf = tokenStore.csrfToken;
  const method = (config.method ?? "get").toLowerCase();
  if (csrf && method !== "get" && method !== "head") {
    config.headers.set("X-CSRF-Token", csrf);
  }
  return config;
});

http.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiFailure>) => {
    const config = error.config as (InternalAxiosRequestConfig & { _retried?: boolean }) | undefined;
    const url = config?.url ?? "";
    const status = error.response?.status ?? 0;

    if (status === 401 && config && !config._retried && !SKIP_REFRESH.some((s) => url.includes(s))) {
      // Anonymous visitors have no session hint and no in-memory refresh token:
      // skip the refresh round-trip entirely (no 401 storms / rate-limit spend).
      if (!hasAuthenticatedHint() && !tokenStore.get().refreshToken) {
        return Promise.reject(
          new ApiError(status, error.response?.data?.error?.code ?? "UNAUTHORIZED", error.response?.data?.error?.message ?? "Authentication required."),
        );
      }
      config._retried = true;
      try {
        const newToken = await refreshSession();
        config.headers.set("Authorization", `Bearer ${newToken}`);
        return http.request(config);
      } catch {
        clearSessionSideEffects();
        if (typeof window !== "undefined") window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
      }
    }

    if (!error.response) {
      throw new ApiError(0, "NETWORK_ERROR", "Network error. Please check your connection and the API URL.");
    }
    const body = error.response.data;
    const apiErr = body?.error;
    throw new ApiError(
      status,
      apiErr?.code ?? "API_ERROR",
      apiErr?.message ?? error.message ?? "Request failed.",
      apiErr?.details,
    );
  },
);

/** Unwrap the backend envelope { success:true, data } */
export async function apiGet<T>(url: string, params?: Record<string, unknown>): Promise<T> {
  const res = await http.get(url, { params });
  return res.data?.data as T;
}
export async function apiPost<T>(url: string, body?: unknown): Promise<T> {
  const res = await http.post(url, body ?? {});
  return res.data?.data as T;
}
export async function apiPatch<T>(url: string, body?: unknown): Promise<T> {
  const res = await http.patch(url, body ?? {});
  return res.data?.data as T;
}
export async function apiPut<T>(url: string, body?: unknown): Promise<T> {
  const res = await http.put(url, body ?? {});
  return res.data?.data as T;
}
export async function apiDelete<T>(url: string, body?: unknown): Promise<T> {
  const res = await http.delete(url, { data: body });
  return res.data?.data as T;
}

/** Server-side fetch for public pages (no credentials). */
export async function serverGet<T>(path: string): Promise<T> {
  const res = await fetch(`${API_UPSTREAM_URL}${path}`, {
    next: { revalidate: 60, tags: ["catalog"] },
    headers: { Accept: "application/json" },
  });
  if (!res.ok) throw new ApiError(res.status, "API_ERROR", "Request failed.");
  const json = (await res.json()) as { data: T };
  return json.data;
}
