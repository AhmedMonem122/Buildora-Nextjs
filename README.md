# Buildora Frontend

Premium multi-vendor marketplace frontend (Next.js 16 App Router, React 19, TypeScript strict) integrated with the Buildora NestJS backend (`/api/v1`, OpenAPI at `/docs-json`).

Demo/portfolio project: fictional content, Stripe **Test Mode** / mock provider only, no real transactions.

## Setup

```bash
npm install
cp .env.example .env.local   # PowerShell: Copy-Item .env.example .env.local
npm run dev                  # http://localhost:3000  → redirects to /en
```

`.env.local` keys:

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | NestJS API base incl. `/api/v1` (default in `.env.example`: deployed Vercel API; local backend: `http://localhost:3000/api/v1`) |
| `NEXT_PUBLIC_SITE_URL` | Canonical site URL for SEO/sitemap |
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Optional public Supabase config for realtime message updates (anon key only — never service-role) |

Backend CORS/trusted origins must include the frontend origin for cookie-mode refresh + CSRF (`AUTH_TRUSTED_ORIGINS`, `CORS_ORIGINS` on the API).

## Commands

```bash
npm run dev            # dev server
npm run build          # production build
npm run start          # production server
npm run lint           # ESLint
npm run typecheck      # tsc --noEmit
npm test               # Vitest unit/component tests
npm run test:e2e       # Playwright (builds + serves on :3100)
npm run api:generate   # regenerate src/lib/api/openapi.d.ts from openapi.json
```

## Architecture notes

- **Routing/i18n:** `app/[locale]` with `next-intl` (`en` LTR / `ar` RTL, `<html lang dir>`), language switcher preserves path.
- **Proxy:** `proxy.ts` (Next 16 Proxy convention) adds locale routing and optimistic redirects for protected segments using a non-credential hint cookie. The NestJS backend remains the authorization authority.
- **Auth:** cookie-mode refresh (HttpOnly backend cookie) is the default path; access + CSRF tokens live **in memory only** (`src/lib/auth/token-store.ts`) — never `localStorage`. Single-flight refresh on 401 with CSRF recovery (`GET /auth/csrf`), no retry loops. Body-mode refresh tokens, if the backend is configured that way, are also kept in memory only.
- **API:** typed Axios services per feature (`src/lib/api/*`), envelope unwrapping (`{success,data}`), normalized `ApiError`, TanStack Query for server state. Generated types: `src/lib/api/openapi.d.ts` from the committed `openapi.json` snapshot (`npm run api:generate`).
- **Rendering:** Server Components for marketing/public pages (ISR categories, `serverGet` with `revalidate: 60`), Client Components for interactive dashboards/cart/forms. No user data is statically cached.
- **Forms:** React Hook Form + Zod (password policy 12–128 chars mirrors the backend), show/hide password toggle, loading states on every submit action, skeleton loaders for every data-driven view.
- **Public marketplace:** categories and published products with active vendor offers come from public endpoints (`/catalog/categories`, `/marketplace/products`). Browsing, search, filtering and sorting work without login; adding to cart and checkout require an account.
- **Uploads:** the account page uploads files through `POST /storage/upload` with client-side type/size checks that mirror the backend limits, and gets private download links through signed URLs.
- **Phone input:** country selector with flag and calling code, international formatting and E.164-based parsing via `libphonenumber-js`.
- **Known backend limitations (honest UI):** no contact endpoint (form validates locally and says so), no wishlist endpoint (omitted), vendor membership/team management is read-only in UI per backend rules.

## Tests

- Vitest + Testing Library: formatting, validation schemas, open-redirect guard, token store, password toggle, status badges (15 tests).
- Playwright: home (LTR), Arabic RTL, protected-route redirect, login password toggle, dark theme, 404, products page — desktop + mobile projects (14 tests).
