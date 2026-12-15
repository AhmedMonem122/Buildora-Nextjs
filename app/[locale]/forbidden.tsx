import { getLocale, getTranslations } from "next-intl/server";
import { ErrorView } from "@/components/features/errors/error-view";

export default async function ForbiddenPage() {
  const locale = await getLocale();
  const safe = locale === "ar" ? "ar" : "en";
  const t = await getTranslations({ locale: safe, namespace: "states" });
  return (
    <ErrorView
      variant="forbidden"
      code={t("forbiddenCode")}
      title={t("forbiddenTitle")}
      subtitle={t("forbiddenSub")}
      homeHref={`/${safe}`}
      homeLabel={t("forbiddenCta")}
      backLabel={t("goBack")}
    />
  );
}
