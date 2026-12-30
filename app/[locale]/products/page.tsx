import { getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { ProductBrowser } from "@/components/features/products/product-browser";
import { PageHeader } from "@/components/shared/states";
import { serverGet } from "@/lib/api/client";
import type { PublicCategoryNode, PublicProduct } from "@/types/domain";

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
  // Server-render the catalog snapshot for SEO and a skeleton-free first paint;
  // the client query still refetches in the background.
  const [initialProducts, initialCategories] = await Promise.all([
    serverGet<PublicProduct[]>("/marketplace/products").catch(() => undefined),
    serverGet<PublicCategoryNode[]>("/catalog/categories").catch(() => undefined),
  ]);
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader title={t("title")} sub={t("noProductsPublicSub")} />
      <ProductBrowser
        key={`${sp.q ?? ""}|${sp.category ?? ""}|${sp.vendor ?? ""}`}
        searchQuery={sp.q ?? ""}
        initialCategory={sp.category ?? ""}
        initialVendor={sp.vendor ?? ""}
        initialProducts={initialProducts}
        initialCategories={initialCategories}
      />
    </div>
  );
}

