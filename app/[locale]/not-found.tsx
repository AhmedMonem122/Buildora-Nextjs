import { getLocale, getTranslations } from "next-intl/server";
import { ErrorView } from "@/components/features/errors/error-view";

export default async function NotFoundPage() {
  // The locale comes from the next-intl request config: segment not-found
  // boundaries are not guaranteed to receive route params (see Next docs).
  const locale = await getLocale();
  const safe = locale === "ar" ? "ar" : "en";
  const t = await getTranslations({ locale: safe, namespace: "states" });
  return (
    <ErrorView
      variant="notFound"
      code={t("notFoundCode")}
      title={t("notFoundTitle")}
      subtitle={t("notFoundSub")}
      homeHref={`/${safe}`}
      homeLabel={t("notFoundCta")}
      backLabel={t("goBack")}
    />
  );
}
