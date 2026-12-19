import { getTranslations } from "next-intl/server";
import { LayoutGrid, Store, CreditCard, MessagesSquare } from "lucide-react";
import { Card } from "@/components/ui/card-badge";
import { Reveal } from "@/components/shared/gsap-reveal";

export default async function ServicesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "services" });
  const items = [
    { icon: LayoutGrid, title: t("s1"), text: t("s1d") },
    { icon: Store, title: t("s2"), text: t("s2d") },
    { icon: CreditCard, title: t("s3"), text: t("s3d") },
    { icon: MessagesSquare, title: t("s4"), text: t("s4d") },
  ];
  return (
    <div className="hero-texture border-b">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <Reveal>
          <p className="inline-flex items-center gap-2 rounded-full border bg-background px-3 py-1 text-xs font-semibold text-primary">
            Buildora
          </p>
          <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">{t("title")}</h1>
          <p className="mt-3 max-w-2xl text-base text-muted-foreground sm:text-lg">{t("sub")}</p>
        </Reveal>
        <Reveal scroll stagger="[data-reveal-item]" className="mt-10 grid gap-5 sm:grid-cols-2">
          {items.map((i) => (
            <Card key={i.title} data-reveal-item className="group p-6 transition-shadow hover:shadow-lg">
              <span className="mb-4 flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary transition-transform group-hover:scale-105">
                <i.icon className="size-5" aria-hidden />
              </span>
              <h2 className="text-lg font-semibold">{i.title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{i.text}</p>
            </Card>
          ))}
        </Reveal>
      </div>
    </div>
  );
}
