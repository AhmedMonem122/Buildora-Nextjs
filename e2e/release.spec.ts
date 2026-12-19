import { test, expect, type Page, type Route } from "@playwright/test";

/**
 * Release-readiness browser checks.
 * Public and auth flows hit the real frontend. Dashboard/RBAC flows use
 * Playwright route interception to supply API responses, because no live test
 * accounts are authorized for production.
 */

function corsHeaders(origin: string) {
  return {
    "access-control-allow-origin": origin,
    "access-control-allow-credentials": "true",
    "access-control-allow-headers": "authorization, content-type, x-csrf-token",
    "access-control-allow-methods": "GET,POST,PATCH,PUT,DELETE,OPTIONS",
    "access-control-max-age": "600",
  };
}

async function respondJson(route: Route, data: unknown, status = 200, message = "Request failed.") {
  const origin = route.request().headers()["origin"] ?? "http://localhost:3100";
  const headers = { ...corsHeaders(origin), "content-type": "application/json" };
  if (route.request().method() === "OPTIONS") {
    await route.fulfill({ status: 204, headers, body: "" });
    return;
  }
  const body = status >= 400 ? { success: false, error: { code: "ERROR", message } } : { success: true, data };
  await route.fulfill({ status, headers, body: JSON.stringify(body) });
}

interface MockOptions {
  user?: Record<string, unknown> | null;
  refreshFails?: boolean;
  overrides?: Record<string, (route: Route) => Promise<void> | void>;
}

const allPermissions = ["platform.admin.view", "platform.admin.manage", "platform.users.manage", "platform.catalog.manage"];

const baseUser = {
  id: "actor-1",
  email: "admin@example.test",
  firstName: "Ada",
  lastName: "Admin",
  status: "ACTIVE",
  emailVerifiedAt: "2026-01-01T00:00:00.000Z",
  createdAt: "2026-01-01T00:00:00.000Z",
  permissions: allPermissions,
  platformRoles: ["SUPER_ADMIN"],
};

async function mockApi(page: Page, options: MockOptions = {}) {
  const user = options.user === undefined ? baseUser : options.user;

  await page.route(/\/api\/v1\//, async (route) => {
    const req = route.request();
    const method = req.method();
    const url = new URL(req.url());
    const path = url.pathname.replace(/^.*\/api\/v1/, "");

    if (method === "OPTIONS") {
      await respondJson(route, null);
      return;
    }

    for (const [pattern, handler] of Object.entries(options.overrides ?? {})) {
      if (new RegExp(pattern).test(`${method} ${path}`)) {
        await handler(route);
        return;
      }
    }

    const send = (data: unknown, status = 200, message?: string) => respondJson(route, data, status, message);

    if (method === "GET" && path === "/auth/csrf") return send({ csrfToken: "csrf-token" });
    if (options.refreshFails && path !== "/auth/refresh") return send(null, 401, "Unauthorized.");
    if (method === "POST" && path === "/auth/refresh") {
      if (options.refreshFails) return send(null, 401, "Invalid refresh token.");
      return send({ accessToken: "access-token", csrfToken: "csrf-token", expiresIn: 900 });
    }
    if (method === "POST" && path === "/auth/logout") return send({ message: "ok" });
    if (method === "GET" && path === "/users/me") {
      if (!user) return send(null, 401, "Unauthorized.");
      return send({ user });
    }
    if (method === "GET" && path === "/notifications") return send([]);
    if (method === "GET" && path === "/cart") return send({ id: "cart-1", items: [] });
    if (method === "GET" && path === "/orders") return send([]);
    if (method === "GET" && path === "/reviews") return send([]);
    if (method === "GET" && path === "/conversations") return send([]);
    if (method === "GET" && path === "/rfq/requests") return send([]);
    return send([]);
  });
}

async function markAuthHint(page: Page, origin: string) {
  await page.context().addCookies([{ name: "buildora_auth_hint", value: "1", url: origin }]);
}

function trackPageIssues(page: Page) {
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  const failedRequests: string[] = [];
  page.on("pageerror", (err) => pageErrors.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("response", (res) => {
    if (res.status() >= 400) failedRequests.push(`${res.status()} ${res.request().method()} ${res.url()}`);
  });
  return { pageErrors, consoleErrors, failedRequests };
}

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
}

test.describe("public marketplace browsing", () => {
  const product = {
    id: "11111111-1111-4111-8111-111111111111",
    name: "Portland cement 50kg",
    primaryCategoryId: "cat-1",
    additionalCategoryIds: [],
    status: "PUBLISHED",
    variants: [{ id: "var-1", isDefault: true }],
    offers: [
      {
        id: "listing-1",
        vendorId: "vendor-1",
        vendorName: "Nile Cement Co.",
        vendorSlug: "nile-cement",
        variantId: "var-1",
        price: 12.5,
        currency: "USD",
        inStock: true,
        availableQuantity: 12,
      },
      {
        id: "listing-2",
        vendorId: "vendor-2",
        vendorName: "Delta Build",
        vendorSlug: "delta-build",
        variantId: "var-1",
        price: 9.75,
        currency: "USD",
        inStock: false,
        availableQuantity: 0,
      },
    ],
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
  const productTwo = {
    ...product,
    id: "22222222-2222-4222-8222-222222222222",
    name: "Steel rebar 12mm",
    offers: [{ ...product.offers[0], id: "listing-3", price: 30, vendorName: "Delta Build" }],
  };
  const categories = [{ id: "cat-1", name: "Cement", parentId: null, children: [] }];

  async function mockMarketplace(page: Page) {
    await page.route("**/api/v1/marketplace/**", async (route) => {
      const url = route.request().url();
      if (route.request().method() === "OPTIONS") return respondJson(route, null);
      const isDetail = /marketplace\/products\/[0-9a-f-]{36}/.test(url);
      await respondJson(route, isDetail ? product : [product, productTwo]);
    });
    await page.route("**/api/v1/catalog/categories**", async (route) => {
      await respondJson(route, categories);
    });
  }

  test("catalog lists products, filters by search, sorts by price, opens detail and sends guests to login", async ({ page }) => {
    const issues = trackPageIssues(page);
    await mockMarketplace(page);
    await page.goto("/en/products");
    await expect(page.getByRole("heading", { level: 1, name: /products/i })).toBeVisible();
    await expect(page.getByText("Portland cement 50kg")).toBeVisible();
    await expect(page.getByText("Steel rebar 12mm")).toBeVisible();

    await page.locator("#product-search").fill("cement");
    await expect(page.getByText("Portland cement 50kg")).toBeVisible();
    await expect(page.getByText("Steel rebar 12mm")).toHaveCount(0);

    await page.locator("#product-search").fill("");
    await page.locator("#sort-filter").selectOption("price-asc");
    const firstCard = page.locator("[data-reveal-card]").first();
    await expect(firstCard).toContainText("Portland cement 50kg");

    await page.getByRole("link", { name: "Portland cement 50kg" }).first().click();
    await expect(page).toHaveURL(/\/en\/products\/11111111/);
    await expect(page.getByRole("heading", { level: 1, name: "Portland cement 50kg" })).toBeVisible();
    await expect(page.getByText("Nile Cement Co.")).toBeVisible();
    await expect(page.getByText("Delta Build")).toBeVisible();
    await expect(page.getByText(/out of stock/i)).toBeVisible();
    await expect(page.getByText(/in stock: 12/i)).toBeVisible();

    // Guest sees "Log in to buy" and is sent to login with a same-site next path.
    await page.getByRole("button", { name: /log in to buy/i }).first().click();
    await expect(page).toHaveURL(/\/en\/login\?next=%2Fen%2Fproducts%2F11111111/);

    await expectNoHorizontalOverflow(page);
    expect(issues.pageErrors).toEqual([]);
  });

  test("public pages load in English and Arabic and stay inside the viewport", async ({ page }) => {
    const issues = trackPageIssues(page);
    const routes = ["/en", "/en/services", "/en/about", "/en/contact", "/en/products", "/en/categories", "/ar", "/ar/products"];
    for (const path of routes) {
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      await expect(page.getByRole("heading").first()).toBeVisible();
      await expectNoHorizontalOverflow(page);
    }
    await page.goto("/ar/products");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    expect(issues.pageErrors).toEqual([]);
  });
});

test.describe("authentication screens", () => {
  test("login and registration show validation messages locally", async ({ page }) => {
    await page.goto("/en/login");
    await expect(page.locator("#email")).toBeVisible();
    await page.getByRole("button", { name: /^log in$/i }).click();
    await expect(page.getByRole("alert").first()).toBeVisible();

    await page.goto("/en/register");
    await expect(page.locator("#email")).toBeVisible();
    await page.getByRole("button", { name: /create account/i }).click();
    await expect(page.getByRole("alert").first()).toBeVisible();
    await page.locator("#email").fill("not-an-email");
    await page.locator("#password").fill("short");
    await page.getByRole("button", { name: /create account/i }).click();
    await expect(page.getByText(/valid email/i)).toBeVisible();
    await expect(page.getByText(/12 characters/i)).toBeVisible();
  });

  test("password recovery validates email and shows the neutral sent state", async ({ page }) => {
    await mockApi(page, {
      overrides: { "^POST /auth/forgot-password$": (route) => respondJson(route, { message: "ok" }) },
    });
    await page.goto("/en/forgot-password");
    await expect(page.locator("#email")).toBeVisible();
    await page.locator("#email").fill("bad");
    await page.getByRole("button", { name: /send reset link/i }).click();
    await expect(page.getByText(/valid email/i)).toBeVisible();

    await page.locator("#email").fill("user@example.test");
    await page.getByRole("button", { name: /send reset link/i }).click();
    await expect(page.getByText(/if an account exists/i)).toBeVisible();
  });

  test("verify-email idle screen shows resend form and verified state after token", async ({ page }) => {
    await mockApi(page, {
      overrides: {
        "^POST /auth/resend-verification$": (route) => respondJson(route, { message: "ok" }),
        "^POST /auth/verify-email$": (route) => respondJson(route, { verified: true }),
      },
    });
    await page.goto("/en/verify-email?email=user%40example.test");
    await expect(page.getByText(/we sent a verification link/i)).toBeVisible();
    await expect(page.locator("#resend-email")).toHaveValue("user@example.test");
    await page.getByRole("button", { name: /resend verification email/i }).click();
    await expect(page.getByRole("status").filter({ hasText: /new verification email/i })).toBeVisible();

    await page.goto("/en/verify-email?token=valid-token-value");
    await expect(page.getByText(/email verified\. you can log in now\./i).first()).toBeVisible();
  });

  test("login returns the buyer to a same-site next path", async ({ page }) => {
    const buyer = { ...baseUser, id: "buyer-1", email: "buyer@example.test", firstName: "Bea", lastName: "Buyer", permissions: [], platformRoles: [] };
    await mockApi(page, {
      overrides: {
        "^POST /auth/login$": (route) =>
          respondJson(route, { user: buyer, accessToken: "access-token", csrfToken: "csrf-token", expiresIn: 900 }),
        "^GET /users/me$": (route) => respondJson(route, { user: buyer }),
      },
    });
    await page.goto("/en/login?next=%2Fen%2Forders");
    await expect(page.locator("#email")).toBeVisible();
    await page.locator("#email").fill("buyer@example.test");
    await page.locator("#password").fill("correct horse battery staple");
    await page.getByRole("button", { name: /^log in$/i }).click();
    await expect(page).toHaveURL(/\/en\/orders$/);
  });
});

test.describe("authenticated dashboards (mocked API)", () => {
  const customer = { ...baseUser, id: "cust-1", email: "customer@example.test", firstName: "Cora", lastName: "Customer", permissions: [], platformRoles: [] };
  const superAdmin = { ...baseUser, id: "admin-2", email: "super@example.test", firstName: "Sam", lastName: "Super", permissions: allPermissions, platformRoles: ["SUPER_ADMIN"] };

  test("customer dashboard restores session, keeps active state and closes the mobile drawer after navigation", async ({ page }) => {
    const issues = trackPageIssues(page);
    await mockApi(page, { user: customer });
    await page.goto("/en");
    await markAuthHint(page, new URL(page.url()).origin);
    await page.goto("/en/account");
    await expect(page).toHaveURL(/\/en\/account$/);
    await expect(page.locator("main").getByText("Cora Customer")).toBeVisible();

    const isDesktop = (page.viewportSize()?.width ?? 1280) >= 1024;
    if (isDesktop) {
      const nav = page.getByRole("navigation", { name: /account/i });
      await expect(nav.getByRole("link", { name: /account/i })).toHaveAttribute("aria-current", "page");
      await expect(nav.getByRole("link", { name: /about|services|contact/i })).toHaveCount(0);
    } else {
      await page.locator('button[aria-haspopup="dialog"]').click();
      const drawer = page.getByRole("dialog");
      await expect(drawer).toBeVisible();
      await expect(drawer.getByRole("link", { name: /about|services|contact/i })).toHaveCount(0);
      await drawer.getByRole("link", { name: /^orders$/i }).click();
      await expect(page).toHaveURL(/\/en\/orders$/);
      await expect(page.getByRole("dialog")).toHaveCount(0);
    }

    // Session survives a reload (refresh + /users/me mocked).
    await page.goto("/en/orders");
    await page.reload();
    await expect(page.getByRole("heading", { level: 1, name: /orders/i })).toBeVisible();
    await expect(page).toHaveURL(/\/en\/orders$/);
    await expectNoHorizontalOverflow(page);
    expect(issues.pageErrors).toEqual([]);
  });

  test("refresh-token failure does not crash the page", async ({ page }) => {
    const issues = trackPageIssues(page);
    await mockApi(page, { user: customer, refreshFails: true });
    await page.goto("/en");
    await markAuthHint(page, new URL(page.url()).origin);
    await page.goto("/en/orders");
    await expect(page.getByRole("heading", { level: 1, name: /orders/i })).toBeVisible();
    await expect(page.getByText(/something went wrong/i).first()).toBeVisible();
    expect(issues.pageErrors).toEqual([]);
  });

  test("vendor dashboard navigation works and closes the mobile drawer", async ({ page }) => {
    const issues = trackPageIssues(page);
    await mockApi(page, { user: customer });
    await page.goto("/en");
    await markAuthHint(page, new URL(page.url()).origin);
    await page.goto("/en/vendor/vendor-123/dashboard");
    await expect(page.getByRole("heading", { level: 1, name: /vendor dashboard/i })).toBeVisible();

    const isDesktop = (page.viewportSize()?.width ?? 1280) >= 1024;
    if (isDesktop) {
      const nav = page.getByRole("navigation", { name: /vendor dashboard/i });
      await expect(nav.getByRole("link", { name: /^vendor dashboard$/i })).toHaveAttribute("aria-current", "page");
      await expect(nav.getByRole("link", { name: /about|services|contact/i })).toHaveCount(0);
    } else {
      await page.locator('button[aria-haspopup="dialog"]').click();
      const drawer = page.getByRole("dialog");
      await drawer.getByRole("link", { name: /listings/i }).click();
      await expect(page).toHaveURL(/\/en\/vendor\/vendor-123\/listings$/);
      await expect(page.getByRole("dialog")).toHaveCount(0);
    }
    await expectNoHorizontalOverflow(page);
    expect(issues.pageErrors).toEqual([]);
  });

  test("admin sees permission-filtered navigation and can assign a role with confirmation", async ({ page }) => {
    const target = { id: "user-2", email: "viewer@example.test", firstName: "Vic", lastName: "Viewer", status: "ACTIVE", createdAt: "2026-01-02T00:00:00.000Z", platformRoles: [{ key: "VIEWER", name: "Viewer" }] };
    const actorRow = { id: superAdmin.id, email: superAdmin.email, firstName: superAdmin.firstName, lastName: superAdmin.lastName, status: "ACTIVE", createdAt: "2026-01-01T00:00:00.000Z", platformRoles: [{ key: "SUPER_ADMIN", name: "Super Administrator" }] };
    const roles = [
      { id: "role-super", key: "SUPER_ADMIN", name: "Super Administrator", description: "Highest role", isSystem: true, permissions: [{ platformPermission: { key: "platform.users.manage", description: "Manage users" } }] },
      { id: "role-viewer", key: "VIEWER", name: "Viewer", description: "Read-only admin", isSystem: true, permissions: [{ platformPermission: { key: "platform.admin.view", description: "View admin" } }] },
    ];
    let assigned = false;
    const issues = trackPageIssues(page);
    await mockApi(page, {
      user: superAdmin,
      overrides: {
        "^GET /admin/users$": (route) => respondJson(route, [actorRow, target]),
        "^GET /admin/platform-roles$": (route) => respondJson(route, roles),
        "^GET /admin/users/user-2/roles$": (route) =>
          respondJson(route, {
            ...target,
            platformRoles: assigned ? [{ platformRole: roles[1] }, { platformRole: roles[0] }] : [{ platformRole: roles[1] }],
          }),
        "^POST /admin/users/user-2/roles$": (route) => {
          assigned = true;
          return respondJson(route, {});
        },
        "^GET /admin/users/admin-2/roles$": (route) =>
          respondJson(route, { ...actorRow, platformRoles: [{ platformRole: roles[0] }] }),
        "^GET /admin/dashboard$": (route) =>
          respondJson(route, { metrics: { users: { value: 2, label: "SIMULATED" }, vendors: { value: 1, label: "SIMULATED" } }, zeroStockListings: 0 }),
      },
    });
    await page.goto("/en");
    await markAuthHint(page, new URL(page.url()).origin);
    await page.goto("/en/admin/users");
    await expect(page.getByRole("heading", { level: 1, name: /users/i })).toBeVisible();
    await expect(page.getByText("viewer@example.test")).toBeVisible();

    // Role management dialog for another user.
    await page.getByRole("button", { name: /manage roles: viewer@example\.test/i }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(/platform roles for vic viewer/i)).toBeVisible();
    await expect(dialog.getByText(/effective permissions/i)).toBeVisible();
    await expect(dialog.getByText("platform.admin.view")).toBeVisible();
    await expect(dialog.getByText(/available platform roles/i)).toBeVisible();

    const superRow = dialog.getByRole("listitem").filter({ hasText: "SUPER_ADMIN" }).first();
    await superRow.getByRole("button", { name: /assign role/i }).click();
    await expect(dialog.getByRole("alertdialog")).toContainText(/assign the role SUPER_ADMIN/i);
    const requestPromise = page.waitForRequest((r) => r.method() === "POST" && r.url().endsWith("/admin/users/user-2/roles"));
    await dialog.getByRole("alertdialog").getByRole("button", { name: /^confirm$/i }).click();
    await requestPromise;
    await expect(page.getByText(/role assigned\./i)).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);

    // Self role management is blocked in the UI.
    await page.getByRole("button", { name: /manage roles: super@example\.test/i }).click();
    const selfDialog = page.getByRole("dialog");
    await expect(selfDialog.getByText(/cannot change your own platform roles/i)).toBeVisible();
    await expect(selfDialog.getByRole("button", { name: /assign role|remove role/i })).toHaveCount(0);
    await page.keyboard.press("Escape");

    await expectNoHorizontalOverflow(page);
    expect(issues.pageErrors).toEqual([]);
  });

  test("admin dashboard renders translated metric cards and hides catalog link without catalog permission", async ({ page }) => {
    const viewOnly = { ...baseUser, id: "viewer-1", email: "viewer@example.test", permissions: ["platform.admin.view"], platformRoles: ["VIEWER"] };
    await mockApi(page, {
      user: viewOnly,
      overrides: {
        "^GET /admin/dashboard$": (route) =>
          respondJson(route, { metrics: { users: { value: 7, label: "SIMULATED" }, orders: { value: 3, label: "SIMULATED" } }, zeroStockListings: 2 }),
      },
    });
    await page.goto("/en");
    await markAuthHint(page, new URL(page.url()).origin);
    await page.goto("/en/admin/dashboard");
    const main = page.locator("main");
    await expect(main.getByText("Users", { exact: true })).toBeVisible();
    await expect(main.getByText("Orders", { exact: true })).toBeVisible();
    await expect(main.getByText("Zero-stock listings")).toBeVisible();
    await expect(main.getByText("7", { exact: true })).toBeVisible();

    const isDesktop = (page.viewportSize()?.width ?? 1280) >= 1024;
    if (isDesktop) {
      const nav = page.getByRole("navigation", { name: /platform admin/i });
      await expect(nav.getByRole("link")).toHaveCount(9);
      await expect(nav.getByRole("link", { name: /catalog/i })).toHaveCount(0);
    }
    await page.goto("/en/admin/users");
    await expect(page.getByRole("button", { name: /manage roles/i })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /suspend/i })).toHaveCount(0);
  });

  test("forbidden role management response is shown clearly", async ({ page }) => {
    const target = { id: "user-2", email: "viewer@example.test", firstName: "Vic", lastName: "Viewer", status: "ACTIVE", createdAt: "2026-01-02T00:00:00.000Z", platformRoles: [] };
    await mockApi(page, {
      user: superAdmin,
      overrides: {
        "^GET /admin/users$": (route) => respondJson(route, [target]),
        "^GET /admin/users/user-2/roles$": (route) => respondJson(route, null, 403, "The requested operation is not allowed."),
        "^GET /admin/platform-roles$": (route) => respondJson(route, null, 403, "The requested operation is not allowed."),
      },
    });
    await page.goto("/en");
    await markAuthHint(page, new URL(page.url()).origin);
    await page.goto("/en/admin/users");
    await page.getByRole("button", { name: /manage roles: viewer@example\.test/i }).click();
    await expect(page.getByRole("dialog").getByText(/do not have permission to manage platform roles/i)).toBeVisible();
  });
});
