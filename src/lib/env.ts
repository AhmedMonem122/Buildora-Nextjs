/**
 * Browser-facing API base: always same-origin `/api/v1`, proxied by the Next.js
 * rewrite to the NestJS upstream. Same-origin is what makes the HttpOnly
 * refresh cookie first-party (cross-site `SameSite=Strict` cookies are dropped
 * by browsers when the API lives on a different registrable domain).
 */
export const API_BASE_URL = "/api/v1";

/** Absolute upstream API base used by server-side fetches and the Next.js rewrite. */
export const API_UPSTREAM_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") ??
  "https://buildora-nestjs-postegresql.vercel.app/api/v1";

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ?? "http://localhost:3000";

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
