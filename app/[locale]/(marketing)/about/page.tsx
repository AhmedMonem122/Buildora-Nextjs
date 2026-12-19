import { getTranslations } from "next-intl/server";
import Image from "next/image";
import { Layers, ShieldCheck, Truck } from "lucide-react";
import { Card } from "@/components/ui/card-badge";
import { Reveal } from "@/components/shared/gsap-reveal";

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "about" });
  const isAr = locale === "ar";
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <Reveal>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">{t("title")}</h1>
        <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{t("intro")}</p>
      </Reveal>
      <Reveal delay={0.08} y={24} className="relative mt-8 aspect-[16/7] overflow-hidden rounded-2xl shadow-xl">
        <Image src="https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1600&q=80" alt="" fill priority sizes="(max-width: 1024px) 100vw, 896px" className="object-cover" />
      </Reveal>
      <Reveal scroll stagger="[data-reveal-item]" className="mt-10 grid gap-5 md:grid-cols-2">
        <Card data-reveal-item className="p-6 transition-shadow hover:shadow-lg">
          <span className="mb-3 flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Layers className="size-5" aria-hidden />
          </span>
          <h2 className="font-semibold">{t("mission")}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t("missionText")}</p>
        </Card>
        <Card data-reveal-item className="p-6 transition-shadow hover:shadow-lg">
          <span className="mb-3 flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Truck className="size-5" aria-hidden />
          </span>
          <h2 className="font-semibold">{t("model")}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t("modelText")}</p>
        </Card>
      </Reveal>
      <p className="mt-6 flex items-center gap-2 text-sm text-muted-foreground">
        <ShieldCheck className="size-4 text-primary" aria-hidden />
        {isAr ? "مشروع محفظة تجريبي — منتجات وموردون خياليون فقط." : "Demo portfolio project — fictional products and vendors only."}
      </p>
    </div>
  );
}
