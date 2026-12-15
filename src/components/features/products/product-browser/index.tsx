"use client";
import * as React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations, useLocale } from "next-intl";
import Link from "next/link";
import { toast } from "sonner";
import { Search, SlidersHorizontal } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { catalogApi } from "@/lib/api/catalog";
import { cartApi } from "@/lib/api/commerce";
import { useAuth } from "@/providers/auth-provider";
import { ProductCard, type ProductWithOffers } from "@/components/features/products/product-card";
import { GridSkeleton, EmptyState, ErrorState } from "@/components/shared/states";
import { ApiError } from "@/lib/api/errors";
import type { PublicCategoryNode } from "@/types/domain";

function flattenCategories(nodes: PublicCategoryNode[], depth = 0, out: { id: string; label: string }[] = []): { id: string; label: string }[] {
  nodes.forEach((n) => {
    out.push({ id: n.id, label: `${"— ".repeat(depth)}${n.name}` });
    if (n.children?.length) flattenCategories(n.children, depth + 1, out);
  });
  return out;
}

export { flattenCategories };

export function ProductBrowser({ searchQuery = "", initialCategory = "" }: { searchQuery?: string; initialCategory?: string }) {
  const t = useTranslations("catalog");
  const tc = useTranslations("common");
  const tNav = useTranslations("nav");
  const locale = useLocale();
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const [q, setQ] = React.useState(searchQuery);
  const [category, setCategory] = React.useState(initialCategory);

  const categories = useQuery({ queryKey: ["categories", "public"], queryFn: () => catalogApi.publicCategories(), staleTime: 60_000 });
  const products = useQuery({
    queryKey: ["products"],
    queryFn: () => catalogApi.listProducts(),
    enabled: isAuthenticated,
    retry: false,
  });

  const addMutation = useMutation({
    mutationFn: async (p: ProductWithOffers) => {
      const offer = p.offers?.[0];
      if (!offer) throw new Error("No active offer for this product.");
      return cartApi.add(offer.id, 1);
    },
    onSuccess: () => {
      toast.success(t("added"));
      void queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not add to cart."),
  });

  const flat = React.useMemo(() => flattenCategories(categories.data ?? []), [categories.data]);
  const all = (products.data ?? []) as ProductWithOffers[];
  const filtered = all.filter((p) => {
    const matchesQ = !q.trim() || p.name.toLowerCase().includes(q.trim().toLowerCase());
    const matchesC = !category || p.primaryCategoryId === category || p.additionalCategoryIds?.includes(category);
    return matchesQ && matchesC;
  });

  if (!isAuthenticated) {
    return (
      <EmptyState
        title={t("noProducts")}
        sub={t("noProductsSub")}
        action={
          <Button asChild>
            <Link href={`/${locale}/login`}>{tNav("login")}</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 rounded-xl border bg-card p-4 sm:flex-row sm:items-end">
        <div className="relative flex-1">
          <label htmlFor="product-search" className="sr-only">{t("searchPlaceholder")}</label>
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input id="product-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("searchPlaceholder")} className="ps-9" />
        </div>
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="size-4 text-muted-foreground" aria-hidden />
          <label htmlFor="category-filter" className="text-sm font-medium">{t("filterCategory")}</label>
          <select
            id="category-filter"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="h-10 rounded-md border border-input bg-background px-3 text-sm shadow-sm"
          >
            <option value="">{t("allCategories")}</option>
            {flat.map((c) => (
              <option key={c.id} value={c.id}>{c.label}</option>
            ))}
          </select>
        </div>
        <Button type="button" variant="outline" onClick={() => { setQ(""); setCategory(""); }}>
          {tc("refresh")}
        </Button>
      </div>

      {products.isPending ? (
        <GridSkeleton />
      ) : products.isError ? (
        products.error instanceof ApiError && products.error.status === 401 ? (
          <ErrorState onRetry={() => void products.refetch()} message={t("noProductsSub")} />
        ) : (
          <ErrorState onRetry={() => void products.refetch()} />
        )
      ) : filtered.length === 0 ? (
        <EmptyState title={t("noProducts")} sub={t("noProductsSub")} />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => (
            <ProductCard key={p.id} product={p} onAdd={(prod) => addMutation.mutate(prod)} adding={addMutation.isPending} />
          ))}
        </div>
      )}
    </div>
  );
}
