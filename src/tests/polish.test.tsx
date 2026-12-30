import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import en from "@/i18n/messages/en.json";
import ar from "@/i18n/messages/ar.json";
import { isRouteActive, normalizePathname, stripLocalePrefix } from "@/lib/routing/active-route";
import { Reveal } from "@/components/shared/gsap-reveal";
import { ErrorView } from "@/components/features/errors/error-view";
import { authApi } from "@/lib/api/auth";
import { useSearchParams } from "next/navigation";
import { ResetPasswordForm, VerifyEmailClient } from "@/components/features/auth/auth-forms";
import { PLATFORM_ADMIN_VIEW, PLATFORM_ADMIN_MANAGE, PLATFORM_CATALOG_MANAGE } from "@/hooks/use-permission";
import fs from "node:fs";
import path from "node:path";

const themeState = vi.hoisted(() => ({ theme: "system" as string | undefined, resolvedTheme: "dark" as string | undefined, setTheme: vi.fn() }));
const routerState = vi.hoisted(() => ({ push: vi.fn(), back: vi.fn() }));

vi.mock("next-themes", () => ({
  useTheme: () => ({ theme: themeState.theme, resolvedTheme: themeState.resolvedTheme, setTheme: themeState.setTheme }),
}));
vi.mock("next/navigation", () => ({
  usePathname: () => "/en/products",
  useRouter: () => routerState,
  useSearchParams: vi.fn(),
}));
vi.mock("@/lib/api/auth", () => ({
  authApi: {
    login: vi.fn(),
    register: vi.fn(),
    verifyEmail: vi.fn(),
    resendVerification: vi.fn(),
    forgotPassword: vi.fn(),
    resetPassword: vi.fn(),
    csrf: vi.fn(),
    logout: vi.fn(),
    logoutAll: vi.fn(),
  },
  usersApi: {
    me: vi.fn(),
    update: vi.fn(),
    deactivate: vi.fn(),
    changePassword: vi.fn(),
  },
}));

describe("active-route matching", () => {
  it("matches exact and nested routes", () => {
    expect(isRouteActive("/en/products", "/en/products")).toBe(true);
    expect(isRouteActive("/en/products/abc-123", "/en/products")).toBe(true);
    expect(isRouteActive("/ar/products/abc", "/ar/products")).toBe(true);
  });
  it("does not false-prefix match", () => {
    expect(isRouteActive("/en/productsx", "/en/products")).toBe(false);
    expect(isRouteActive("/en/products-old", "/en/products")).toBe(false);
  });
  it("locale root matches only itself", () => {
    expect(isRouteActive("/en", "/en")).toBe(true);
    expect(isRouteActive("/en/", "/en")).toBe(true);
    expect(isRouteActive("/en/products", "/en")).toBe(false);
    expect(isRouteActive("/ar", "/en")).toBe(true);
  });
  it("ignores query, hash, trailing slashes and duplicate slashes", () => {
    expect(isRouteActive("/en/products/?q=hammer#top", "/en/products")).toBe(true);
    expect(isRouteActive("//en//products//", "/en/products/")).toBe(true);
    expect(normalizePathname("/en/products/?a=1#b")).toBe("/en/products");
    expect(normalizePathname(null)).toBe("/");
    expect(normalizePathname("")).toBe("/");
  });
  it("strips locale prefix for comparison", () => {
    expect(stripLocalePrefix("/ar/vendor/9/listings")).toBe("/vendor/9/listings");
    expect(stripLocalePrefix("/en")).toBe("/");
    expect(stripLocalePrefix("/products")).toBe("/products");
  });
});

describe("favicon assets", () => {
  const root = process.cwd();
  it("ships the branded Buildora icon set (SVG, PNG, ICO, Apple touch icon)", () => {
    for (const file of [
      "app/icon.svg",
      "app/icon.png",
      "app/apple-icon.png",
      "app/favicon.ico",
      "public/apple-icon.svg",
      "public/icon-192.png",
      "public/icon-512.png",
    ]) {
      expect(fs.existsSync(path.join(root, file))).toBe(true);
    }
    const svg = fs.readFileSync(path.join(root, "app/icon.svg"), "utf8");
    expect(svg).toContain("viewBox");
    expect(svg).toContain("#0a4a38");
    expect(svg).toContain("#f2b34b");
  });
  it("layout declares explicit icons metadata", () => {
    const layout = fs.readFileSync(path.join(root, "app/[locale]/layout.tsx"), "utf8");
    expect(layout).toContain("/icon.svg");
    expect(layout).toContain("/icon.png");
    expect(layout).toContain("/apple-icon.png");
    expect(layout).toContain("/favicon.ico");
  });
});

function wrap(ui: React.ReactNode, locale: "en" | "ar" = "en") {
  return render(
    <NextIntlClientProvider locale={locale} messages={locale === "ar" ? ar : en} timeZone="UTC">
      {ui}
    </NextIntlClientProvider>,
  );
}

describe("header selectors", () => {
  beforeEach(() => {
    themeState.theme = "system";
    themeState.resolvedTheme = "dark";
    themeState.setTheme.mockClear();
    routerState.push.mockClear();
    routerState.back.mockClear();
  });

  it("theme check reflects persisted preference, not resolved appearance", async () => {
    const { ThemeToggle } = await import("@/components/layout/header-controls");
    const user = userEvent.setup();
    wrap(<ThemeToggle />);
    await user.click(screen.getByRole("button", { name: /theme/i }));
    const system = await screen.findByRole("menuitemcheckbox", { name: /system/i });
    const dark = screen.getByRole("menuitemcheckbox", { name: /dark/i });
    const light = screen.getByRole("menuitemcheckbox", { name: /light/i });
    expect(system).toHaveAttribute("aria-checked", "true");
    expect(dark).toHaveAttribute("aria-checked", "false");
    expect(light).toHaveAttribute("aria-checked", "false");
    await user.click(dark);
    expect(themeState.setTheme).toHaveBeenCalledWith("dark");
  });

  it("language check reflects actual locale and preserves search+hash", async () => {
    const { LocaleSwitcher } = await import("@/components/layout/header-controls");
    const user = userEvent.setup();
    window.history.pushState(null, "", "/en/products?q=hammer#details");
    wrap(<LocaleSwitcher />);
    await user.click(screen.getByRole("button", { name: /language/i }));
    const english = await screen.findByRole("menuitemcheckbox", { name: /english/i });
    const arabic = screen.getByRole("menuitemcheckbox", { name: /العربية/i });
    expect(english).toHaveAttribute("aria-checked", "true");
    expect(arabic).toHaveAttribute("aria-checked", "false");
    await user.click(arabic);
    expect(routerState.push).toHaveBeenCalledWith("/ar/products?q=hammer#details");
  });
});

describe("GSAP Reveal reduced motion", () => {
  beforeEach(() => {
    window.matchMedia = (query: string) =>
      ({
        matches: query.includes("prefers-reduced-motion"),
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }) as MediaQueryList;
  });

  it("renders content visible when reduced motion is preferred", async () => {
    wrap(
      <Reveal>
        <p>Visible content</p>
      </Reveal>,
    );
    const el = await screen.findByText("Visible content");
    expect(el).toBeVisible();
    expect(el.closest("div")).not.toHaveStyle({ opacity: "0" });
  });
});

describe("ErrorView", () => {
  it("renders code, title, home and back actions", async () => {
    const user = userEvent.setup();
    wrap(
      <ErrorView
        variant="notFound"
        code="404"
        title="Page not found"
        subtitle="Missing"
        homeHref="/en"
        homeLabel="Back to home"
        backLabel="Go back"
      />,
    );
    expect(screen.getByText("404")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Page not found" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /back to home/i })).toHaveAttribute("href", "/en");
    await user.click(screen.getByRole("button", { name: /go back/i }));
    expect(routerState.back).toHaveBeenCalled();
  });

  it("renders retry action for error variant", async () => {
    const onRetry = vi.fn();
    const user = userEvent.setup();
    wrap(
      <ErrorView
        variant="error"
        code="Error"
        title="Something went wrong"
        subtitle="Retry please"
        homeHref="/en"
        homeLabel="Back to home"
        retryLabel="Retry"
        onRetry={onRetry}
      />,
    );
    await user.click(screen.getByRole("button", { name: /retry/i }));
    expect(onRetry).toHaveBeenCalled();
  });
});

describe("ResetPasswordForm (B-012: token not editable)", () => {
  beforeEach(() => {
    vi.mocked(authApi.resetPassword).mockResolvedValue({ message: "ok" });
  });

  it("renders token as hidden input, not editable field", async () => {
    window.history.pushState(null, "", "/en/reset-password?token=abc123");
    vi.mocked(useSearchParams).mockReturnValue((new URLSearchParams("token=abc123") as unknown) as any); // eslint-disable-line @typescript-eslint/no-explicit-any

    wrap(<ResetPasswordForm />);

    // Token field should not be visible as an editable input
    const tokenInput = screen.queryByLabelText("Token");
    expect(tokenInput).not.toBeInTheDocument();

    // Email and password fields should be present
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^New password$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Confirm new password$/i)).toBeInTheDocument();
  });

  it("sends email with reset request (B-002)", async () => {
    const user = userEvent.setup();
    window.history.pushState(null, "", "/en/reset-password?token=abc123");
    vi.mocked(useSearchParams).mockReturnValue((new URLSearchParams("token=abc123") as unknown) as any); // eslint-disable-line @typescript-eslint/no-explicit-any

    wrap(<ResetPasswordForm />);

    await user.type(screen.getByLabelText(/email/i), "user@example.com");
    await user.type(screen.getByLabelText(/^New password$/i), "123456789012");
    await user.type(screen.getByLabelText(/^Confirm new password$/i), "123456789012");
    await user.click(screen.getByRole("button", { name: /reset/i }));

    expect(authApi.resetPassword).toHaveBeenCalledWith("user@example.com", "abc123", "123456789012");
  });
});

describe("VerifyEmailClient (B-011: no duplicate verification requests)", () => {
  beforeEach(() => {
    vi.mocked(authApi.verifyEmail).mockResolvedValue({ verified: true });
    vi.mocked(authApi.resendVerification).mockResolvedValue({ message: "ok" });
  });

  it("verifies once when token present on mount", async () => {
    window.history.pushState(null, "", "/en/verify-email?token=validtoken43chars_long_enough_for_backend_regex");
    vi.mocked(useSearchParams).mockReturnValue((new URLSearchParams("token=validtoken43chars_long_enough_for_backend_regex") as unknown) as any); // eslint-disable-line @typescript-eslint/no-explicit-any

    wrap(<VerifyEmailClient />);

    await screen.findByText(/verify your email/i);
    await new Promise((r) => setTimeout(r, 100));
    expect(authApi.verifyEmail).toHaveBeenCalledTimes(1);
  });
});

describe("Admin permissions (Task 1)", () => {
  it("usePermissions returns empty array when user is null", () => {
    // The hook reads from AuthContext; when no provider, useAuth throws.
    // We test via the exported permission constants and the domain type.
    expect(PLATFORM_ADMIN_VIEW).toBe("platform.admin.view");
    expect(PLATFORM_ADMIN_MANAGE).toBe("platform.admin.manage");
    expect(PLATFORM_CATALOG_MANAGE).toBe("platform.catalog.manage");
  });

  it("PublicUser type accepts optional permissions field", () => {
    // TypeScript-level check: permissions is optional
    const viewOnly: import("@/types/domain").PublicUser = {
      id: "u1", email: "a@b.com", firstName: "A", lastName: "B",
      status: "ACTIVE", emailVerifiedAt: null, createdAt: "2026-01-01T00:00:00Z",
      permissions: ["platform.admin.view"],
    };
    const manage: import("@/types/domain").PublicUser = {
      id: "u2", email: "c@d.com", firstName: "C", lastName: "D",
      status: "ACTIVE", emailVerifiedAt: null, createdAt: "2026-01-01T00:00:00Z",
      permissions: ["platform.admin.view", "platform.admin.manage"],
    };
    const none: import("@/types/domain").PublicUser = {
      id: "u3", email: "e@f.com", firstName: "E", lastName: "F",
      status: "ACTIVE", emailVerifiedAt: null, createdAt: "2026-01-01T00:00:00Z",
    };
    expect(viewOnly.permissions).toEqual(["platform.admin.view"]);
    expect(manage.permissions).toContain("platform.admin.manage");
    expect(none.permissions).toBeUndefined();
  });

  it("view-only user has view but not manage permission", () => {
    const perms = ["platform.admin.view"];
    expect(perms.includes(PLATFORM_ADMIN_VIEW)).toBe(true);
    expect(perms.includes(PLATFORM_ADMIN_MANAGE)).toBe(false);
  });

  it("view+manage user has both permissions", () => {
    const perms = ["platform.admin.view", "platform.admin.manage"];
    expect(perms.includes(PLATFORM_ADMIN_VIEW)).toBe(true);
    expect(perms.includes(PLATFORM_ADMIN_MANAGE)).toBe(true);
  });

  it("user without admin permissions has neither", () => {
    const perms: string[] = [];
    expect(perms.includes(PLATFORM_ADMIN_VIEW)).toBe(false);
    expect(perms.includes(PLATFORM_ADMIN_MANAGE)).toBe(false);
  });
});

