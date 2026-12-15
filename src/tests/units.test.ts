import { describe, it, expect } from "vitest";
import { formatMoney, formatDate, safeNextPath } from "@/lib/utils";
import { loginSchema, registerSchema, resetSchema } from "@/lib/validations/schemas";
import { ApiError } from "@/lib/api/errors";
import { tokenStore } from "@/lib/auth/token-store";

const t = (k: string) => k;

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
    expect(resetSchema(t).safeParse({ token: "tok", newPassword: "123456789012", confirm: "123456789012" }).success).toBe(true);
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
});
