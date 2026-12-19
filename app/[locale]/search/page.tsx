import { getTranslations } from "next-intl/server";
import { ProductBrowser } from "@/components/features/products/product-browser";
import { PageHeader } from "@/components/shared/states";

export default async function SearchPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const { locale } = await params;
  const sp = await searchParams;
  const t = await getTranslations({ locale, namespace: "catalog" });
  const ts = await getTranslations({ locale, namespace: "states" });
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader title={t("searchTitle")} sub={sp.q ? `${ts("resultsFor")}: “${sp.q}”` : undefined} />
      <ProductBrowser key={sp.q ?? ""} searchQuery={sp.q ?? ""} />
    </div>
  );
}
