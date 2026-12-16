import { headers } from "next/headers";
import { getTranslations } from "next-intl/server";
import { ErrorView } from "@/components/features/errors/error-view";
import { isLocale } from "@/i18n/routing";

export default async function RootNotFoundPage() {
  const h = await headers();
  const pathname = h.get("x-buildora-pathname") ?? "";
  const segments = pathname.split("/").filter(Boolean);
  const urlLocale = segments[0] === "ar" || segments[0] === "en" ? segments[0] : "en";
  const safe = isLocale(urlLocale) ? urlLocale : "en";
  const t = await getTranslations({ locale: safe, namespace: "states" });
  return (
    <div className="nf-shell">
      <style>{`
        .nf-shell { min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 2rem; text-align: center; background: #faf8f5; color: #211a13; }
        @media (prefers-color-scheme: dark) {
          .nf-shell { background: #171410; color: #f3ede6; }
        }
      `}</style>
      <ErrorView
        variant="notFound"
        code={t("notFoundCode")}
        title={t("notFoundTitle")}
        subtitle={t("notFoundSub")}
        homeHref={`/${safe}`}
        homeLabel={t("notFoundCta")}
        backLabel={t("goBack")}
      />
    </div>
  );
}
