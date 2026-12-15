import { test, expect } from "@playwright/test";

test("home page renders in English LTR", async ({ page }) => {
  await page.goto("/en");
  await expect(page).toHaveTitle(/Buildora/);
  const html = page.locator("html");
  await expect(html).toHaveAttribute("lang", "en");
  await expect(html).toHaveAttribute("dir", "ltr");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("Arabic renders RTL", async ({ page }) => {
  await page.goto("/ar");
  const html = page.locator("html");
  await expect(html).toHaveAttribute("lang", "ar");
  await expect(html).toHaveAttribute("dir", "rtl");
});

test("protected route redirects to login with next param", async ({ page }) => {
  await page.goto("/en/account");
  await expect(page).toHaveURL(/\/en\/login\?next=/);
});

test("login page shows password toggle", async ({ page }) => {
  await page.goto("/en/login");
  await expect(page.getByLabel(/password/i).first()).toBeVisible();
  await expect(page.getByRole("button", { name: /show password/i })).toBeVisible();
});

test("theme toggle switches to dark", async ({ page }) => {
  await page.goto("/en");
  await page.getByRole("button", { name: /theme/i }).click();
  await expect(page.getByRole("menuitemcheckbox", { name: /dark/i })).toHaveAttribute("aria-checked", "false");
  await page.getByRole("menuitemcheckbox", { name: /dark/i }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await expect(page.getByRole("menuitemcheckbox", { name: /dark/i })).toHaveAttribute("aria-checked", "true");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /theme/i }).click();
  await expect(page.getByRole("menuitemcheckbox", { name: /dark/i })).toHaveAttribute("aria-checked", "true");
});

test("unknown page shows not-found", async ({ page }) => {
  const res = await page.goto("/en/this-page-does-not-exist-xyz");
  expect(res?.status()).toBe(404);
});

test("products page loads (skeleton then content/empty)", async ({ page }) => {
  await page.goto("/en/products");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});
