import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/shared/states";
import { CartClient } from "@/components/features/cart/cart-checkout";
export default async function CartPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "cart" });
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader title={t("title")} />
      <CartClient />
    </div>
  );
}
