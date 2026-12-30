import { getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { ProductBrowser } from "@/components/features/products/product-browser";
import { PageHeader } from "@/components/shared/states";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "catalog" });
  return { title: t("title") };
}

export default async function ProductsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ category?: string; q?: string; vendor?: string }>;
}) {
  const { locale } = await params;
  const sp = await searchParams;
  const t = await getTranslations({ locale, namespace: "catalog" });
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader title={t("title")} sub={t("noProductsPublicSub")} />
      <ProductBrowser key={`${sp.q ?? ""}|${sp.category ?? ""}|${sp.vendor ?? ""}`} searchQuery={sp.q ?? ""} initialCategory={sp.category ?? ""} initialVendor={sp.vendor ?? ""} />
    </div>
  );
}

