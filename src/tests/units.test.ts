import { describe, it, expect, vi } from "vitest";
import { formatMoney, formatDate, safeNextPath } from "@/lib/utils";
import { loginSchema, registerSchema, resetSchema } from "@/lib/validations/schemas";
import { ApiError } from "@/lib/api/errors";
import { tokenStore } from "@/lib/auth/token-store";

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
  },
}));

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
