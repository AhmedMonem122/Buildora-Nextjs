import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/shared/states";
import { CartClient } from "@/components/features/cart/cart-checkout";
export default async function CartPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "cart" });
  return (
    <>
      <PageHeader title={t("title")} />
      <CartClient />
    </>
  );
}
