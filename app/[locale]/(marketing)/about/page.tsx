import { getTranslations } from "next-intl/server";
import Image from "next/image";
import { Layers, ShieldCheck, Truck } from "lucide-react";
import { Card } from "@/components/ui/card-badge";

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "about" });
  const isAr = locale === "ar";
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{t("title")}</h1>
      <p className="mt-4 text-lg text-muted-foreground">{t("intro")}</p>
      <div className="relative mt-8 aspect-[16/7] overflow-hidden rounded-2xl">
        <Image src="https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1600&q=80" alt="" fill priority sizes="(max-width: 1024px) 100vw, 896px" className="object-cover" />
      </div>
      <div className="mt-10 grid gap-5 md:grid-cols-2">
        <Card className="p-6">
          <Layers className="mb-3 size-6 text-primary" aria-hidden />
          <h2 className="font-semibold">{t("mission")}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t("missionText")}</p>
        </Card>
        <Card className="p-6">
          <Truck className="mb-3 size-6 text-primary" aria-hidden />
          <h2 className="font-semibold">{t("model")}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t("modelText")}</p>
        </Card>
      </div>
      <p className="mt-6 flex items-center gap-2 text-sm text-muted-foreground">
        <ShieldCheck className="size-4 text-primary" aria-hidden />
        {isAr ? "مشروع محفظة تجريبي — منتجات وموردون خياليون فقط." : "Demo portfolio project — fictional products and vendors only."}
      </p>
    </div>
  );
}
