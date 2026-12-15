import { getTranslations } from "next-intl/server";
import { ErrorView } from "@/components/features/errors/error-view";

export default async function NotFoundPage({ params }: { params?: Promise<{ locale: string }> }) {
  const locale = params ? (await params).locale : "en";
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
