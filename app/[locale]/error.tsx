"use client";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { AlertTriangle } from "lucide-react";
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations("states");
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <AlertTriangle className="mb-4 size-12 text-destructive" aria-hidden />
      <h1 className="text-2xl font-bold">{t("errorTitle")}</h1>
      <p className="mt-2 text-muted-foreground">{t("errorSub")}</p>
      <Button type="button" className="mt-6" onClick={reset}>{t("retry")}</Button>
    </div>
  );
}
