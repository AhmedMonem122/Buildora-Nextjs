import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatMoney(value: string | number | null | undefined, currency = "USD", locale = "en-US"): string {
  if (value === null || value === undefined || value === "") return "—";
  const n = typeof value === "string" ? Number(value) : value;
  if (Number.isNaN(n)) return String(value);
  try {
    return new Intl.NumberFormat(locale, { style: "currency", currency: currency.toUpperCase() }).format(n);
  } catch {
    return new Intl.NumberFormat(locale, { style: "currency", currency: "USD", currencyDisplay: "code" }).format(n);
  }
}

export function formatNumber(value: number, locale = "en-US"): string {
  return new Intl.NumberFormat(locale).format(value);
}

export function formatDate(value: string | Date | null | undefined, locale = "en-US"): string {
  if (!value) return "—";
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(d);
}

export function formatDateTime(value: string | Date | null | undefined, locale = "en-US"): string {
  if (!value) return "—";
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(d);
}

export function intlLocale(locale: string): string {
  return locale === "ar" ? "ar-EG" : "en-US";
}

/** Validate a post-login redirect: same-origin relative paths only (open-redirect guard). */
export function safeNextPath(next: string | null | undefined, locale: string): string {
  const fallback = `/${locale}/account`;
  if (!next) return fallback;
  if (!next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return fallback;
  // Must stay within the same locale segment when one is present.
  const seg = next.split("/")[1];
  if (seg !== locale && (seg === "en" || seg === "ar")) return fallback;
  if (seg !== locale) return `/${locale}${next.startsWith("/") ? next : `/${next}`}`;
  return next;
}

export function truncateId(id: string): string {
  return id.length > 14 ? `${id.slice(0, 8)}…${id.slice(-4)}` : id;
}
