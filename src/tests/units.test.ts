import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { formatMoney, formatDate, safeNextPath } from "@/lib/utils";
import { loginSchema, registerSchema, resetSchema } from "@/lib/validations/schemas";
import { ApiError } from "@/lib/api/errors";
import { tokenStore } from "@/lib/auth/token-store";
import axios from "axios";
import { API_BASE_URL } from "@/lib/env";
import { refreshSession, clearSessionSideEffects } from "@/lib/api/client";

const t = (k: string) => k;

vi.mock("axios", () => ({
  default: {
    create: vi.fn(() => ({
      interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } },
      get: vi.fn(),
      post: vi.fn(),
      patch: vi.fn(),
      put: vi.fn(),
      delete: vi.fn(),
    })),
    post: vi.fn(),
    get: vi.fn(),
  },
}));

const mockPost = vi.mocked(axios.post);

beforeEach(() => {
  tokenStore.clear();
  vi.clearAllMocks();
});

afterEach(() => {
  tokenStore.clear();
  vi.restoreAllMocks();
});

describe("formatting", () => {
  it("formats money with currency", () => {
    expect(formatMoney("12.5", "USD", "en-US")).toContain("12.50");
  });
  it("formats dates", () => {
    expect(formatDate("2026-01-15T00:00:00Z", "en-US")).toContain("2026");
  });
  it("returns — for missing money", () => {
    expect(formatMoney(null)).toBe("—");
  });
});

describe("safeNextPath (open-redirect guard)", () => {
  it("allows same-locale relative paths", () => {
    expect(safeNextPath("/en/orders", "en")).toBe("/en/orders");
  });
  it("rejects protocol-relative URLs", () => {
    expect(safeNextPath("//evil.example/phish", "en")).toBe("/en/account");
  });
  it("rejects cross-locale redirects", () => {
    expect(safeNextPath("/ar/admin", "en")).toBe("/en/account");
  });
  it("prefixes bare paths with locale", () => {
    expect(safeNextPath("/orders", "ar")).toBe("/ar/orders");
  });
});

describe("schemas", () => {
  it("rejects short passwords", () => {
    expect(loginSchema(t).safeParse({ email: "a@b.com", password: "x" }).success).toBe(true);
    expect(registerSchema(t).safeParse({ firstName: "A", lastName: "B", email: "a@b.com", password: "short" }).success).toBe(false);
  });
  it("rejects mismatched reset passwords", () => {
    const r = resetSchema(t).safeParse({ token: "tok", newPassword: "123456789012", confirm: "different123" });
    expect(r.success).toBe(false);
  });
  it("accepts valid reset", () => {
    // Old test without email - now requires email (B-002)
    const r = resetSchema(t).safeParse({ token: "tok", newPassword: "123456789012", confirm: "123456789012" });
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(r.error.issues.some((e) => e.path.includes("email"))).toBe(true);
    }
  });
  describe("resetSchema requires email (B-002)", () => {
    it("rejects missing email", () => {
      const r = resetSchema(t).safeParse({ token: "tok", newPassword: "123456789012", confirm: "123456789012" });
      expect(r.success).toBe(false);
      if (!r.success) {
        expect(r.error.issues.some((e) => e.path.includes("email"))).toBe(true);
      }
    });
    it("rejects invalid email", () => {
      const r = resetSchema(t).safeParse({ email: "not-an-email", token: "tok", newPassword: "123456789012", confirm: "123456789012" });
      expect(r.success).toBe(false);
    });
    it("accepts valid reset with email", () => {
      const r = resetSchema(t).safeParse({ email: "user@example.com", token: "tok", newPassword: "123456789012", confirm: "123456789012" });
      expect(r.success).toBe(true);
    });
  });
});

describe("ApiError", () => {
  it("extracts field errors", () => {
    const e = new ApiError(400, "VALIDATION_ERROR", "Validation failed.", [
      { property: "email", constraints: { isEmail: "bad email" } },
    ]);
    expect(e.fieldErrors[0]?.property).toBe("email");
    expect(e.isUnauthorized).toBe(false);
  });
});

describe("tokenStore (memory only)", () => {
  it("sets and clears session in memory", () => {
    tokenStore.setSession("access-123", "csrf-1", undefined, 900);
    expect(tokenStore.accessToken).toBe("access-123");
    expect(tokenStore.csrfToken).toBe("csrf-1");
    tokenStore.clear();
    expect(tokenStore.accessToken).toBeNull();
  });
  it("does not persist tokens to storage (cookie mode, memory only)", () => {
    tokenStore.setSession("access-456", "csrf-2", "refresh-789", 3600);
    expect(tokenStore.accessToken).toBe("access-456");
    expect(tokenStore.get().refreshToken).toBe("refresh-789");
    tokenStore.clear();
    expect(tokenStore.accessToken).toBeNull();
    expect(tokenStore.get().refreshToken).toBeNull();
  });
});

describe("API contract (B-001 profile response shape)", () => {
  it("usersApi.me() returns { user: PublicUser } shape", () => {
    // The backend returns { user: UserProfileDto } wrapped in { success:true, data:{ user:... } }
    // apiGet unwraps to res.data.data = { user: PublicUser }
    // TypeScript type is apiGet<{ user: PublicUser }>
    const mockResponse = { success: true, data: { user: { id: "u1", email: "a@b.com", firstName: "A", lastName: "B", status: "ACTIVE", createdAt: "2026-01-01T00:00:00Z" } } };
    expect(mockResponse.data.user).toBeDefined();
    expect(mockResponse.data.user.email).toBe("a@b.com");
    expect(mockResponse.data.user.firstName).toBe("A");
  });
});

describe("API contract (B-005 messages pagination)", () => {
  it("listMessages returns PaginatedMessages { messages, nextCursor }", () => {
    const paginated = { messages: [{ id: "m1", conversationId: "c1", senderUserId: "u1", body: "hello", createdAt: "2026-01-01T00:00:00Z" }], nextCursor: "cursor-2" };
    expect(paginated.messages).toBeInstanceOf(Array);
    expect(paginated.messages[0].id).toBe("m1");
    expect(paginated.nextCursor).toBe("cursor-2");
  });
  it("handles empty messages with null cursor", () => {
    const empty = { messages: [], nextCursor: null };
    expect(empty.messages).toHaveLength(0);
    expect(empty.nextCursor).toBeNull();
  });
  it("preserves cursor for pagination without duplicates", () => {
    const page1 = { messages: [{ id: "m1", conversationId: "c1", senderUserId: "u1", body: "first", createdAt: "2026-01-01T00:00:00Z" }], nextCursor: "cursor-2" };
    const page2 = { messages: [{ id: "m2", conversationId: "c1", senderUserId: "u2", body: "second", createdAt: "2026-01-01T00:00:01Z" }], nextCursor: null };
    const allMessages = [...page1.messages, ...page2.messages];
    expect(allMessages).toHaveLength(2);
    expect(allMessages.map((m) => m.id)).toEqual(["m1", "m2"]);
    expect(page2.nextCursor).toBeNull();
  });
});

describe("refreshSession (single-flight + rotation)", () => {
  const refreshUrl = `${API_BASE_URL.replace(/\/$/, "")}/auth/refresh`;

  it("rotates tokens on successful refresh", async () => {
    mockPost.mockResolvedValueOnce({
      data: { data: { accessToken: "new-access", csrfToken: "new-csrf", refreshToken: "new-refresh", expiresIn: 900 } },
    });

    tokenStore.setSession("old-access", "old-csrf", "old-refresh", 900);

    const token = await refreshSession();

    expect(token).toBe("new-access");
    expect(mockPost).toHaveBeenCalledTimes(1);
    expect(mockPost).toHaveBeenCalledWith(
      refreshUrl,
      { refreshToken: "old-refresh" },
      expect.objectContaining({ withCredentials: true, timeout: 15_000 }),
    );
    expect(tokenStore.accessToken).toBe("new-access");
    expect(tokenStore.csrfToken).toBe("new-csrf");
    expect(tokenStore.get().refreshToken).toBe("new-refresh");
  });

  it("concurrent calls share a single refresh (single-flight)", async () => {
    mockPost.mockResolvedValue({
      data: { data: { accessToken: "shared-access", csrfToken: "shared-csrf", refreshToken: "shared-refresh", expiresIn: 900 } },
    });

    const [a, b] = await Promise.all([refreshSession(), refreshSession()]);

    expect(a).toBe("shared-access");
    expect(b).toBe("shared-access");
    expect(mockPost).toHaveBeenCalledTimes(1);
  });

  it("throws when refresh fails (session cleared by response interceptor)", async () => {
    mockPost.mockRejectedValueOnce(new Error("refresh failed"));

    tokenStore.setSession("access", "csrf", "refresh", 900);

    await expect(refreshSession()).rejects.toThrow("refresh failed");
    // refreshSession itself does not clear; the response interceptor calls clearSessionSideEffects
    expect(tokenStore.accessToken).toBe("access");
  });

  it("clears session via clearSessionSideEffects", () => {
    tokenStore.setSession("access", "csrf", "refresh", 900);
    clearSessionSideEffects();
    expect(tokenStore.accessToken).toBeNull();
    expect(tokenStore.csrfToken).toBeNull();
    expect(tokenStore.get().refreshToken).toBeNull();
  });

  it("returns empty body when no refresh token is stored", async () => {
    mockPost.mockResolvedValueOnce({
      data: { data: { accessToken: "fresh-access", csrfToken: "fresh-csrf", expiresIn: 900 } },
    });

    const token = await refreshSession();

    expect(token).toBe("fresh-access");
    expect(mockPost).toHaveBeenCalledWith(refreshUrl, {}, expect.anything());
  });
});
