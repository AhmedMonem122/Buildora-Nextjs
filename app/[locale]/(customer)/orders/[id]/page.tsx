import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { PageHeader } from "@/components/shared/states";
import { OrderDetail } from "@/components/features/orders/orders-client";
export default async function OrderPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  const t = await getTranslations({ locale, namespace: "orders" });
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-muted-foreground">
        <Link href={`/${locale}/orders`} className="hover:text-foreground hover:underline">{t("title")}</Link>
        <span aria-hidden> / </span>
        <span aria-current="page">{t("detail")}</span>
      </nav>
      <PageHeader title={t("detail")} />
      <OrderDetail id={id} />
    </div>
  );
}
