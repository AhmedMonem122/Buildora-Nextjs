import { getTranslations } from "next-intl/server";
import { LayoutGrid, Store, CreditCard, MessagesSquare } from "lucide-react";
import { Card } from "@/components/ui/card-badge";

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
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{t("title")}</h1>
      <p className="mt-3 max-w-2xl text-muted-foreground">{t("sub")}</p>
      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        {items.map((i) => (
          <Card key={i.title} className="p-6">
            <span className="mb-4 flex size-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <i.icon className="size-5" aria-hidden />
            </span>
            <h2 className="font-semibold">{i.title}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{i.text}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
