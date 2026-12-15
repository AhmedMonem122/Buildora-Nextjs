import { NextResponse, type NextRequest } from "next/server";
import createIntlMiddleware from "next-intl/middleware";
import { routing, AUTH_HINT_COOKIE } from "./src/i18n/routing";

const intl = createIntlMiddleware(routing);

/** Locale-aware prefixes that require a session (optimistic hint only — the NestJS backend remains authoritative). */
const PROTECTED = [
  "account",
  "cart",
  "checkout",
  "orders",
  "messages",
  "notifications",
  "vendor",
  "admin",
  "rfq",
] as const;

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const segments = pathname.split("/").filter(Boolean);
  const locale = segments[0] === "ar" || segments[0] === "en" ? segments[0] : null;
  const section = locale ? segments[1] : segments[0];

  if (locale && section && (PROTECTED as readonly string[]).includes(section)) {
    const hasHint = request.cookies.get(AUTH_HINT_COOKIE)?.value === "1";
    if (!hasHint) {
      const url = request.nextUrl.clone();
      url.pathname = `/${locale}/login`;
      url.searchParams.set("next", pathname);
      return NextResponse.redirect(url);
    }
  }
  return intl(request);
}

export const config = {
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
