import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import en from "@/i18n/messages/en.json";
import ar from "@/i18n/messages/ar.json";
import { isRouteActive, normalizePathname, stripLocalePrefix } from "@/lib/routing/active-route";
import { Reveal } from "@/components/shared/gsap-reveal";
import { ErrorView } from "@/components/features/errors/error-view";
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
  it("ships Buildora SVG icons and no default favicon.ico", () => {
    expect(fs.existsSync(path.join(root, "app/icon.svg"))).toBe(true);
    expect(fs.existsSync(path.join(root, "public/apple-icon.svg"))).toBe(true);
    expect(fs.existsSync(path.join(root, "app/favicon.ico"))).toBe(false);
    const svg = fs.readFileSync(path.join(root, "app/icon.svg"), "utf8");
    expect(svg).toContain("viewBox");
    expect(svg).toContain("#211a13");
  });
  it("layout declares explicit icons metadata", () => {
    const layout = fs.readFileSync(path.join(root, "app/[locale]/layout.tsx"), "utf8");
    expect(layout).toContain("/icon.svg");
    expect(layout).toContain("/apple-icon.svg");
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
