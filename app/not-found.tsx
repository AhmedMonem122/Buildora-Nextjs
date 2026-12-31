import Link from "next/link";
import { headers } from "next/headers";
import { getTranslations } from "next-intl/server";
import { Building2 } from "lucide-react";
import { ErrorView } from "@/components/features/errors/error-view";
import { isLocale } from "@/i18n/routing";

/**
 * Global 404 boundary for paths that do not resolve to any route (for example
 * `/en/unknown-page`). It renders inside the root layout, so global Tailwind
 * tokens and fonts are available; the minimal brand chrome keeps the page
 * presentable even though the locale providers are not mounted here.
 */
export default async function RootNotFoundPage() {
  const h = await headers();
  const pathname = h.get("x-buildora-pathname") ?? "";
  const segments = pathname.split("/").filter(Boolean);
  const urlLocale = segments[0] === "ar" || segments[0] === "en" ? segments[0] : "en";
  const safe = isLocale(urlLocale) ? urlLocale : "en";
  const t = await getTranslations({ locale: safe, namespace: "states" });
  const year = new Date().getFullYear();
  return (
    <div className="nf-shell flex min-h-dvh flex-col bg-background text-foreground">
      <header className="border-b bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center px-4 sm:px-6 lg:px-8">
          <Link
            href={`/${safe}`}
            className="flex shrink-0 items-center gap-2 text-lg font-bold tracking-tight"
            aria-label="Buildora"
          >
            <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Building2 className="size-5" aria-hidden />
            </span>
            <span>Buildora</span>
          </Link>
          <Link
            href={`/${safe === "ar" ? "en" : "ar"}${pathname.replace(/^\/(en|ar)(?=\/|$)/, "")}`}
            className="ms-auto rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            {safe === "ar" ? "English" : "العربية"}
          </Link>
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:py-16">
        <ErrorView
          variant="notFound"
          code={t("notFoundCode")}
          title={t("notFoundTitle")}
          subtitle={t("notFoundSub")}
          homeHref={`/${safe}`}
          homeLabel={t("notFoundCta")}
          backLabel={t("goBack")}
        />
      </main>
      <footer className="border-t py-6 text-center text-xs text-muted-foreground">
        © {year} Buildora
      </footer>
    </div>
  );
}
