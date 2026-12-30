import { getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductDetailClient } from "@/components/features/products/product-detail";
import { serverGet } from "@/lib/api/client";
import type { PublicProduct } from "@/types/domain";

function fetchProduct(id: string): Promise<PublicProduct | null> {
  return serverGet<PublicProduct>(`/marketplace/products/${encodeURIComponent(id)}`).catch(() => null);
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; id: string }> }): Promise<Metadata> {
  const { locale, id } = await params;
  const t = await getTranslations({ locale, namespace: "catalog" });
  const product = await fetchProduct(id);
  if (!product) {
    return { title: t("viewProduct"), robots: { index: false, follow: true } };
  }
  const vendorNames = [...new Set(product.offers.map((offer) => offer.vendorName))];
  const description =
    vendorNames.length > 0
      ? `${product.name} — available from ${vendorNames.join(", ")} on Buildora.`
      : t("inStockHint");
  return {
    title: product.name,
    description,
    alternates: { canonical: `/${locale}/products/${product.id}` },
    openGraph: { title: product.name, description, type: "website" },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { id } = await params;
  // Server-render the product for SEO and a real 404 for unknown ids; the client
  // query hydrates from this snapshot and revalidates in the background.
  const product = await fetchProduct(id);
  if (!product) notFound();
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <ProductDetailClient productId={id} initialProduct={product} />
    </div>
  );
}
