import { getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { ProductDetailClient } from "@/components/features/products/product-detail";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; id: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "catalog" });
  return { title: t("viewProduct"), description: t("inStockHint"), robots: { index: false, follow: true } };
}

export default async function ProductPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { id } = await params;
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <ProductDetailClient productId={id} />
    </div>
  );
}
