/**
 * In-memory credential store. Access tokens (and any body-mode refresh token)
 * live ONLY in this module memory — never localStorage/sessionStorage.
 * Cookie-mode refresh tokens are HttpOnly cookies managed by the backend.
 */
interface TokenState {
  accessToken: string | null;
  csrfToken: string | null;
  refreshToken: string | null;
  expiresAt: number | null;
}

let state: TokenState = { accessToken: null, csrfToken: null, refreshToken: null, expiresAt: null };
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((fn) => fn());
}

export const tokenStore = {
  get(): TokenState {
    return state;
  },
  get accessToken() {
    return state.accessToken;
  },
  get csrfToken() {
    return state.csrfToken;
  },
  get isAuthenticated() {
    return Boolean(state.accessToken);
  },
  subscribe(fn: () => void): () => void {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  set(partial: Partial<TokenState>) {
    state = { ...state, ...partial };
    emit();
  },
  setSession(accessToken: string, csrfToken?: string | null, refreshToken?: string | null, expiresIn?: number) {
    state = {
      accessToken,
      csrfToken: csrfToken ?? state.csrfToken,
      refreshToken: refreshToken ?? state.refreshToken,
      expiresAt: expiresIn ? Date.now() + expiresIn * 1000 : null,
    };
    emit();
  },
  clear() {
    state = { accessToken: null, csrfToken: null, refreshToken: null, expiresAt: null };
    emit();
  },
};

export const SESSION_EXPIRED_EVENT = "buildora:session-expired";
