import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/shared/states";
import { OrdersList } from "@/components/features/orders/orders-client";
export default async function OrdersPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "orders" });
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader title={t("title")} />
      <OrdersList />
    </div>
  );
}
