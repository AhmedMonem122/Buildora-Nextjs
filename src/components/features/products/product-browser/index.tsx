"use client";
import * as React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations, useLocale } from "next-intl";
import Link from "next/link";
import { toast } from "sonner";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { catalogApi } from "@/lib/api/catalog";
import { cartApi } from "@/lib/api/commerce";
import { useAuth } from "@/providers/auth-provider";
import { ProductCard, type ProductWithOffers } from "@/components/features/products/product-card";
import { GridSkeleton, EmptyState, ErrorState } from "@/components/shared/states";
import type { PublicCategoryNode, PublicProduct } from "@/types/domain";
import { Reveal } from "@/components/shared/gsap-reveal";

function flattenCategories(nodes: PublicCategoryNode[], depth = 0, out: { id: string; label: string }[] = []): { id: string; label: string }[] {
  nodes.forEach((n) => {
    out.push({ id: n.id, label: `${"— ".repeat(depth)}${n.name}` });
    if (n.children?.length) flattenCategories(n.children, depth + 1, out);
  });
  return out;
}

export { flattenCategories };

/** Adapt the public marketplace shape to the card shape (all offers are already active). */
export function toProductCardModel(p: PublicProduct): ProductWithOffers {
  return {
    ...p,
    offers: p.offers.map((o) => ({
      id: o.id,
      vendorId: o.vendorId,
      variantId: o.variantId,
      price: String(o.price),
      currency: o.currency,
      status: "ACTIVE" as const,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    })),
  };
}

export function ProductBrowser({
  searchQuery = "",
  initialCategory = "",
  initialVendor = "",
  initialProducts,
  initialCategories,
}: {
  searchQuery?: string;
  initialCategory?: string;
  initialVendor?: string;
  initialProducts?: PublicProduct[];
  initialCategories?: PublicCategoryNode[];
}) {
  const t = useTranslations("catalog");
  const tc = useTranslations("common");
  const tNav = useTranslations("nav");
  const locale = useLocale();
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const [q, setQ] = React.useState(searchQuery);
  const [category, setCategory] = React.useState(initialCategory);
  const [sort, setSort] = React.useState<"name" | "price-asc" | "price-desc">("name");
  const [vendor, setVendor] = React.useState(initialVendor);

  const categories = useQuery({
    queryKey: ["categories", "public"],
    queryFn: () => catalogApi.publicCategories(),
    initialData: initialCategories,
    staleTime: 60_000,
  });
  const products = useQuery({
    queryKey: ["products", "public"],
    queryFn: () => catalogApi.publicProducts(),
    initialData: initialProducts,
    staleTime: 30_000,
    retry: false,
  });

  const addMutation = useMutation({
    mutationFn: async (p: ProductWithOffers) => {
      const offer = (p.offers ?? []).find((o) => o.status === "ACTIVE");
      if (!offer) throw new Error("No active offer for this product.");
      return cartApi.add(offer.id, 1);
    },
    onSuccess: () => {
      toast.success(t("added"));
      void queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : t("addFailed")),
  });

  const flat = React.useMemo(() => flattenCategories(categories.data ?? []), [categories.data]);
  const raw = React.useMemo(() => (products.data ?? []) as PublicProduct[], [products.data]);
  const vendorOptions = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const p of raw) for (const o of p.offers) if (!map.has(o.vendorSlug)) map.set(o.vendorSlug, o.vendorName);
    return [...map.entries()].map(([slug, name]) => ({ slug, name })).sort((a, b) => a.name.localeCompare(b.name));
  }, [raw]);
  const all = React.useMemo(
    () => raw.filter((p) => !vendor || p.offers.some((o) => o.vendorSlug === vendor)).map(toProductCardModel),
    [raw, vendor],
  );
  const filtered = React.useMemo(() => {
    const needle = q.trim().toLowerCase();
    const rows = all.filter((p) => {
      const matchesQ = !needle || p.name.toLowerCase().includes(needle);
      const matchesC = !category || p.primaryCategoryId === category || p.additionalCategoryIds?.includes(category);
      return matchesQ && matchesC;
    });
    if (sort === "name") return rows;
    const priceOf = (p: ProductWithOffers) => {
      const prices = (p.offers ?? []).map((o) => Number(o.price)).filter(Number.isFinite);
      return prices.length ? Math.min(...prices) : Number.POSITIVE_INFINITY;
    };
    return [...rows].sort((a, b) => (sort === "price-asc" ? priceOf(a) - priceOf(b) : priceOf(b) - priceOf(a)));
  }, [all, q, category, sort]);

  const hasFilters = Boolean(q.trim() || category || vendor);

  return (
    <div>
      <div className="mb-6 grid gap-3 rounded-2xl border bg-card p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-[1fr_auto_auto_auto_auto] lg:items-end">
        <div className="space-y-1.5 sm:col-span-2 lg:col-span-1">
          <label htmlFor="product-search" className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {tc("search")}
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input id="product-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("searchPlaceholder")} className="ps-9" />
          </div>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="category-filter" className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <SlidersHorizontal className="size-3.5" aria-hidden /> {t("filterCategory")}
          </label>
          <select
            id="category-filter"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm shadow-sm lg:w-52"
          >
            <option value="">{t("allCategories")}</option>
            {flat.map((c) => (
              <option key={c.id} value={c.id}>{c.label}</option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="vendor-filter" className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {t("filterVendor")}
          </label>
          <select
            id="vendor-filter"
            value={vendor}
            onChange={(e) => setVendor(e.target.value)}
            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm shadow-sm lg:w-48"
          >
            <option value="">{t("allVendors")}</option>
            {vendorOptions.map((v) => (
              <option key={v.slug} value={v.slug}>{v.name}</option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="sort-filter" className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {t("sortBy")}
          </label>
          <select
            id="sort-filter"
            value={sort}
            onChange={(e) => setSort(e.target.value as typeof sort)}
            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm shadow-sm lg:w-44"
          >
            <option value="name">{t("sortName")}</option>
            <option value="price-asc">{t("sortPriceAsc")}</option>
            <option value="price-desc">{t("sortPriceDesc")}</option>
          </select>
        </div>
        <Button type="button" variant="outline" onClick={() => { setQ(""); setCategory(""); setVendor(""); setSort("name"); }} disabled={!hasFilters && sort === "name"}>
          <X className="size-4" aria-hidden /> {t("clearFilters")}
        </Button>
      </div>

      {products.isPending ? (
        <GridSkeleton />
      ) : products.isError ? (
        <ErrorState onRetry={() => void products.refetch()} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title={t("noProducts")}
          sub={all.length === 0 ? t("noProductsPublicSub") : t("noProductsSub")}
          action={all.length === 0 && isAuthenticated ? undefined : hasFilters ? (
            <Button type="button" variant="outline" onClick={() => { setQ(""); setCategory(""); setVendor(""); }}>
              {t("clearFilters")}
            </Button>
          ) : undefined}
        />
      ) : (
        <>
          <p className="mb-4 text-sm text-muted-foreground">
            {filtered.length} {t("resultsCount")}
          </p>
          <Reveal scroll stagger="[data-reveal-card]" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((p) => (
              <div key={p.id} data-reveal-card className="flex flex-col">
                <ProductCard
                  product={p}
                  onAdd={isAuthenticated ? (prod) => addMutation.mutate(prod) : undefined}
                  adding={addMutation.isPending}
                />
              </div>
            ))}
          </Reveal>
          {!isAuthenticated ? (
            <div className="mt-8 flex flex-col items-center justify-between gap-3 rounded-2xl border bg-muted/40 p-5 text-center sm:flex-row sm:text-start">
              <p className="text-sm text-muted-foreground">{t("loginToBuy")}</p>
              <Button asChild>
                <Link href={`/${locale}/login?next=/${locale}/products`}>{tNav("login")}</Link>
              </Button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
