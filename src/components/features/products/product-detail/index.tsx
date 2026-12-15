"use client";
import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations, useLocale } from "next-intl";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ShoppingCart, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card-badge";
import { catalogApi } from "@/lib/api/catalog";
import { cartApi } from "@/lib/api/commerce";
import { useAuth } from "@/providers/auth-provider";
import { ErrorState, FormSkeleton, StatusBadge } from "@/components/shared/states";
import { formatMoney, intlLocale, truncateId } from "@/lib/utils";
import { fallbackImage } from "@/components/features/products/product-card";
import Image from "next/image";
import Link from "next/link";

export function ProductDetailClient({ productId }: { productId: string }) {
  const t = useTranslations("catalog");
  const locale = useLocale();
  const intl = intlLocale(locale);
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuth();
  const [quantity, setQuantity] = React.useState(1);

  const product = useQuery({ queryKey: ["product", productId], queryFn: () => catalogApi.getProduct(productId), enabled: isAuthenticated, retry: false });
  const variants = useQuery({ queryKey: ["variants", productId], queryFn: () => catalogApi.listVariants(productId), enabled: isAuthenticated, retry: false });

  const add = useMutation({
    mutationFn: (listingId: string) => cartApi.add(listingId, quantity),
    onSuccess: () => { toast.success(t("added")); void queryClient.invalidateQueries({ queryKey: ["cart"] }); router.push(`/${locale}/cart`); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed."),
  });

  // Listings are per-vendor; we resolve offers by probing known variant listing endpoints is not possible without vendorId.
  // We surface variant data and let users add via listing ID from a listing if provided in URL.
  const [listingId, setListingId] = React.useState(() =>
    typeof window === "undefined" ? "" : new URLSearchParams(window.location.search).get("listing") ?? "",
  );

  if (!isAuthenticated) {
    return (
      <ErrorState
        message={t("noProductsSub")}
      />
    );
  }
  if (product.isPending) return <FormSkeleton />;
  if (product.isError) return <ErrorState onRetry={() => void product.refetch()} />;

  const p = product.data;
  const img = fallbackImage(p.id + p.name);
  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border bg-muted">
        <Image src={img} alt={p.name} fill priority sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
      </div>
      <div className="space-y-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-3xl font-bold tracking-tight">{p.name}</h1>
            <StatusBadge status={p.status} />
          </div>
          <p className="mt-2 text-sm text-muted-foreground">{t("inStockHint")}</p>
        </div>

        <Card>
          <CardHeader><CardTitle>{t("variants")}</CardTitle></CardHeader>
          <CardContent>
            {variants.isPending ? <FormSkeleton /> : variants.isError || !variants.data?.length ? (
              <p className="text-sm text-muted-foreground">—</p>
            ) : (
              <ul className="space-y-2">
                {variants.data.map((v) => (
                  <li key={v.id} className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm">
                    <span className="font-mono text-xs" dir="ltr">{truncateId(v.id)}</span>
                    {v.isDefault ? <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">★</span> : null}
                    <StatusBadge status={v.status} />
                    <span className="text-muted-foreground">{JSON.stringify(v.values)?.slice(0, 120)}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>{t("listings")}</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">
              {locale === "ar"
                ? "العروض تخص موردين محددين. الصق معرّف عرض نشط (من مورد) لإضافته إلى السلة — السعر والمخزون يتحقق منهما الخادم."
                : "Offers belong to specific vendors. Paste an active listing ID (from a vendor) to add it to the cart — price and stock are verified by the server."}
            </p>
            <div className="flex flex-wrap items-end gap-2">
              <div className="min-w-56 flex-1 space-y-1">
                <label htmlFor="listing-id" className="text-sm font-medium">{t("listing")} ID</label>
                <input id="listing-id" dir="ltr" value={listingId} onChange={(e) => setListingId(e.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 font-mono text-xs" placeholder="UUID" />
              </div>
              <div className="flex items-center gap-1">
                <Button type="button" variant="outline" size="icon" aria-label="−" disabled={quantity <= 1} onClick={() => setQuantity((q) => Math.max(1, q - 1))}><Minus className="size-4" aria-hidden /></Button>
                <span className="w-10 text-center font-semibold" aria-live="polite">{quantity}</span>
                <Button type="button" variant="outline" size="icon" aria-label="+" onClick={() => setQuantity((q) => q + 1)}><Plus className="size-4" aria-hidden /></Button>
              </div>
              <Button type="button" size="lg" loading={add.isPending} disabled={add.isPending || !listingId.trim()} onClick={() => add.mutate(listingId.trim())}>
                <ShoppingCart className="size-4" aria-hidden /> {t("addToCart")}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              {formatMoney(0, "USD", intl).split("0")[0]} — {variants.data?.length ?? 0} {t("variants")}
            </p>
            <Button asChild variant="link" className="px-0"><Link href={`/${locale}/products`}>← {t("title")}</Link></Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
