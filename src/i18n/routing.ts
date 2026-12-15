import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["en", "ar"] as const,
  defaultLocale: "en",
  localePrefix: "always",
});

export type Locale = (typeof routing.locales)[number];
export const isLocale = (v: string): v is Locale => v === "en" || v === "ar";
export const localeDir = (l: Locale): "ltr" | "rtl" => (l === "ar" ? "rtl" : "ltr");
export const AUTH_HINT_COOKIE = "buildora_auth_hint";
