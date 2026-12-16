"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { isLocale, localeDir } from "@/i18n/routing";

export function HtmlAttributes() {
  const pathname = usePathname();
  useEffect(() => {
    const segments = pathname.split("/").filter(Boolean);
    const urlLocale = segments[0] === "ar" || segments[0] === "en" ? segments[0] : "en";
    const locale = isLocale(urlLocale) ? urlLocale : "en";
    const html = document.documentElement;
    html.lang = locale;
    html.dir = localeDir(locale);
  }, [pathname]);
  return null;
}
