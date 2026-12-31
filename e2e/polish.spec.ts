import { test, expect } from "@playwright/test";

test("favicon is the Buildora SVG, not the default ico", async ({ page }) => {
  await page.goto("/en");
  const iconHrefs = await page
    .locator('link[rel="icon"]')
    .evaluateAll((links) => links.map((link) => link.getAttribute("href") ?? ""));
  expect(iconHrefs.some((href) => /\/icon\.(svg|png)/.test(href))).toBe(true);
  const res = await page.request.get("/icon.svg");
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("image/svg+xml");
  const body = await res.text();
  expect(body).toContain("#0a4a38");
  const png = await page.request.get("/icon.png");
  expect(png.status()).toBe(200);
  expect(png.headers()["content-type"]).toContain("image/png");
  const ico = await page.request.get("/favicon.ico");
  expect(ico.status()).toBe(200);
  const icoBytes = await ico.body();
  expect(icoBytes.includes(Buffer.from([0x89, 0x50, 0x4e, 0x47]))).toBe(true);
  const apple = await page.request.get("/apple-icon.png");
  expect(apple.status()).toBe(200);
  expect(apple.headers()["content-type"]).toContain("image/png");
});

test("desktop nav marks current section, nested detail keeps parent active", async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 1280) < 1024, "desktop nav only visible at lg breakpoint");
  await page.goto("/en/products");
  await expect(page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: /products/i })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: /home/i })).not.toHaveAttribute("aria-current", "page");
  await page.goto("/en/products/some-product-id");
  await expect(page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: /products/i })).toHaveAttribute("aria-current", "page");
});

test("false-prefix route does not activate Products nav", async ({ page }) => {
  const res = await page.goto("/en/productsx");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: /page not found/i })).toBeVisible();
  const productsLink = page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: /products/i });
  if ((await productsLink.count()) > 0) {
    await expect(productsLink).not.toHaveAttribute("aria-current", "page");
  }
});

test("mobile nav marks current page", async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) >= 1024, "mobile menu only visible below lg breakpoint");
  await page.goto("/en/about");
  await page.getByRole("button", { name: /menu/i }).click();
  await expect(page.getByRole("navigation", { name: "Mobile" }).getByRole("link", { name: /about/i })).toHaveAttribute("aria-current", "page");
});

test("theme selector checks persisted preference, system stays checked under dark OS", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/en");
  await page.evaluate(() => localStorage.removeItem("theme"));
  await page.reload();
  await page.getByRole("button", { name: /theme/i }).click();
  await expect(page.getByRole("menuitemcheckbox", { name: /system/i })).toHaveAttribute("aria-checked", "true");
  await expect(page.getByRole("menuitemcheckbox", { name: /dark/i })).toHaveAttribute("aria-checked", "false");
  await page.getByRole("menuitemcheckbox", { name: /dark/i }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await expect(page.getByRole("menuitemcheckbox", { name: /dark/i })).toHaveAttribute("aria-checked", "true");
  await expect(page.getByRole("menuitemcheckbox", { name: /system/i })).toHaveAttribute("aria-checked", "false");
});

test("language selector checks current locale and switches with RTL", async ({ page }) => {
  await page.goto("/en/products?q=hammer");
  await page.getByRole("button", { name: /language/i }).click();
  await expect(page.getByRole("menuitemcheckbox", { name: /english/i })).toHaveAttribute("aria-checked", "true");
  await expect(page.getByRole("menuitemcheckbox", { name: /العربية/i })).toHaveAttribute("aria-checked", "false");
  await page.getByRole("menuitemcheckbox", { name: /العربية/i }).click();
  await expect(page).toHaveURL(/\/ar\/products\?q=hammer/);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await page.getByRole("button", { name: /اللغة|language/i }).click();
  await expect(page.getByRole("menuitemcheckbox", { name: /العربية/i })).toHaveAttribute("aria-checked", "true");
});

test("locale 404 keeps true 404 semantics in en and ar", async ({ page }) => {
  const en = await page.goto("/en/this-page-does-not-exist-xyz");
  expect(en?.status()).toBe(404);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { name: /page not found/i })).toBeVisible();
  await expect(page.getByText("404", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /back to home/i })).toBeVisible();

  const ar = await page.goto("/ar/this-page-does-not-exist-xyz");
  expect(ar?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: /الصفحة غير موجودة/ })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "ar");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
});

test("root unmatched URL shows root 404 fallback", async ({ page }) => {
  const res = await page.goto("/no-such-path-xyz");
  expect(res?.status()).toBe(404);
  await expect(page.getByText("404", { exact: true })).toBeVisible();
});

test("forbidden route is a distinct 403 view, not the 404 page", async ({ page }) => {
  // forbidden() throws after the localized shell streams, so Next keeps the
  // initial 200 status but renders the dedicated forbidden UI with its own
  // 403 code (documented streaming behavior). The UI must not be the 404 view.
  await page.goto("/en/forbidden");
  await expect(page.getByRole("heading", { name: /access denied/i })).toBeVisible();
  await expect(page.getByText("403", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: /page not found/i })).toHaveCount(0);

  await page.goto("/ar/forbidden");
  await expect(page.getByRole("heading", { name: /تم رفض الوصول/ })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
});

test("hero content is visible with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en");
  const heading = page.getByRole("heading", { level: 1 });
  await expect(heading).toBeVisible();
  const opacity = await heading.evaluate((el) => getComputedStyle(el).opacity);
  expect(opacity).toBe("1");
});

test("root 404 respects dark color scheme", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/en/this-page-does-not-exist-xyz");
  await expect(page.getByRole("heading", { name: /page not found/i })).toBeVisible();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  const shell = page.locator(".nf-shell");
  // Chromium serialises the oklch design tokens as lab(); accept either form of the dark surface.
  await expect(shell).toHaveCSS("background-color", /^(lab\(3\.|rgb\(23, 20, 16\))/);
});
