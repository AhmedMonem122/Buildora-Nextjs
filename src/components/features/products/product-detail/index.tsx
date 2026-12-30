"use client";
import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations, useLocale } from "next-intl";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ShoppingCart, Minus, Plus, Store, PackageCheck, PackageX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card-badge";
import { catalogApi } from "@/lib/api/catalog";
import { cartApi } from "@/lib/api/commerce";
import { useAuth } from "@/providers/auth-provider";
import { ErrorState, FormSkeleton, StatusBadge } from "@/components/shared/states";
import { formatMoney, intlLocale } from "@/lib/utils";
import { fallbackImage } from "@/components/features/products/product-card";
import type { PublicOffer, PublicProduct } from "@/types/domain";
import { Reveal } from "@/components/shared/gsap-reveal";
import Image from "next/image";
import Link from "next/link";

function OfferRow({
  offer,
  quantity,
  setQuantity,
  onAdd,
  adding,
  canBuy,
  onLogin,
}: {
  offer: PublicOffer;
  quantity: number;
  setQuantity: (fn: (q: number) => number) => void;
  onAdd: () => void;
  adding: boolean;
  canBuy: boolean;
  onLogin: () => void;
}) {
  const t = useTranslations("catalog");
  const tc = useTranslations("common");
  const locale = useLocale();
  const intl = intlLocale(locale);
  return (
    <li className="flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 font-semibold">
          <Store className="size-4 text-primary" aria-hidden />
          <span className="truncate">{offer.vendorName}</span>
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span className="font-mono" dir="ltr">…{offer.variantId.slice(-6)}</span>
          {offer.inStock ? (
            <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300">
              <PackageCheck className="size-3.5" aria-hidden /> {t("inStockCount", { count: offer.availableQuantity })}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-destructive">
              <PackageX className="size-3.5" aria-hidden /> {t("outOfStock")}
            </span>
          )}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3 sm:justify-end">
        <p className="text-lg font-bold" dir="ltr">
          {formatMoney(offer.price, offer.currency, intl)}
        </p>
        <div className="flex items-center gap-1">
          <Button type="button" variant="outline" size="icon" aria-label={tc("decrease")} disabled={quantity <= 1 || !canBuy} onClick={() => setQuantity((q) => Math.max(1, q - 1))}>
            <Minus className="size-4" aria-hidden />
          </Button>
          <span className="w-8 text-center font-semibold" aria-live="polite">{quantity}</span>
          <Button type="button" variant="outline" size="icon" aria-label={tc("increase")} disabled={!canBuy || quantity >= offer.availableQuantity} onClick={() => setQuantity((q) => Math.min(offer.availableQuantity, q + 1))}>
            <Plus className="size-4" aria-hidden />
          </Button>
        </div>
        {canBuy ? (
          <Button type="button" loading={adding} disabled={adding || !offer.inStock} onClick={onAdd}>
            <ShoppingCart className="size-4" aria-hidden /> {t("addToCart")}
          </Button>
        ) : (
          <Button type="button" variant="outline" onClick={onLogin}>
            {t("loginToBuyShort")}
          </Button>
        )}
      </div>
    </li>
  );
}

export function ProductDetailClient({ productId, initialProduct }: { productId: string; initialProduct?: PublicProduct }) {
  const t = useTranslations("catalog");
  const locale = useLocale();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuth();
  const [quantities, setQuantities] = React.useState<Record<string, number>>({});

  const product = useQuery({
    queryKey: ["marketplace-product", productId],
    queryFn: () => catalogApi.publicProduct(productId),
    initialData: initialProduct,
    retry: false,
  });
  const add = useMutation({
    mutationFn: ({ listingId, quantity }: { listingId: string; quantity: number }) => cartApi.add(listingId, quantity),
    onSuccess: () => {
      toast.success(t("added"));
      void queryClient.invalidateQueries({ queryKey: ["cart"] });
      router.push(`/${locale}/cart`);
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : t("addFailed")),
  });

  const goLogin = () => router.push(`/${locale}/login?next=${encodeURIComponent(`/${locale}/products/${productId}`)}`);

  if (product.isPending) return <FormSkeleton />;
  if (product.isError) return <ErrorState onRetry={() => void product.refetch()} />;

  const p = product.data;
  const img = fallbackImage(p.id + p.name);
  const offers = p.offers ?? [];

  return (
    <Reveal>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="space-y-4">
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border bg-muted shadow-sm">
            <Image src={img} alt={p.name} fill priority sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl border bg-card p-3">
              <p className="text-xs text-muted-foreground">{t("variants")}</p>
              <p className="font-semibold">{p.variants.length}</p>
            </div>
            <div className="rounded-xl border bg-card p-3">
              <p className="text-xs text-muted-foreground">{t("listings")}</p>
              <p className="font-semibold">{offers.length}</p>
            </div>
          </div>
        </div>

        <div className="space-y-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-3xl font-bold tracking-tight">{p.name}</h1>
              <StatusBadge status={p.status} />
            </div>
            <p className="mt-2 text-sm text-muted-foreground">{t("inStockHint")}</p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Store className="size-5 text-primary" aria-hidden /> {t("offersTitle")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {offers.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t("noOffers")}</p>
              ) : (
                <ul className="space-y-3">
                  {offers.map((offer) => (
                    <OfferRow
                      key={offer.id}
                      offer={offer}
                      quantity={quantities[offer.id] ?? 1}
                      setQuantity={(fn) => setQuantities((prev) => ({ ...prev, [offer.id]: fn(prev[offer.id] ?? 1) }))}
                      onAdd={() => add.mutate({ listingId: offer.id, quantity: quantities[offer.id] ?? 1 })}
                      adding={add.isPending}
                      canBuy={isAuthenticated}
                      onLogin={goLogin}
                    />
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <div className="flex flex-wrap items-center gap-3">
            <Button asChild variant="outline"><Link href={`/${locale}/products`}>← {t("title")}</Link></Button>
            <span className="text-xs text-muted-foreground">{t("serverPricingNote")}</span>
          </div>
        </div>
      </div>
    </Reveal>
  );
}
