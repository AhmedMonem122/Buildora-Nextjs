import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";

export default async function NotFoundPage({ params }: { params?: Promise<{ locale: string }> }) {
  const locale = params ? (await params).locale : "en";
  const safe = locale === "ar" ? "ar" : "en";
  const t = await getTranslations({ locale: safe, namespace: "states" });
  const tn = await getTranslations({ locale: safe, namespace: "nav" });
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <Compass className="mb-4 size-12 text-primary" aria-hidden />
      <h1 className="text-3xl font-bold">{t("notFoundTitle")}</h1>
      <p className="mt-2 text-muted-foreground">{t("notFoundSub")}</p>
      <Button asChild className="mt-6"><Link href={`/${safe}`}>{tn("home")}</Link></Button>
    </div>
  );
}
