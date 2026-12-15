"use client";
import { useLocale, useTranslations } from "next-intl";
import { ErrorView } from "@/components/features/errors/error-view";

export default function ErrorPage({
  reset,
  retry,
}: {
  error: unknown;
  reset?: () => void;
  retry?: () => void;
}) {
  const t = useTranslations("states");
  const tc = useTranslations("common");
  const locale = useLocale();
  const onRetry = retry ?? reset;
  return (
    <ErrorView
      variant="error"
      code={t("errorCode")}
      title={t("errorTitle")}
      subtitle={t("errorSub")}
      homeHref={`/${locale}`}
      homeLabel={t("errorHome")}
      {...(onRetry ? { retryLabel: tc("retry"), onRetry } : {})}
    />
  );
}
