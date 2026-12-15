import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/shared/states";
import { CheckoutClient } from "@/components/features/cart/cart-checkout";
export default async function CheckoutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "checkout" });
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader title={t("title")} sub={t("sub")} />
      <CheckoutClient />
    </div>
  );
}
