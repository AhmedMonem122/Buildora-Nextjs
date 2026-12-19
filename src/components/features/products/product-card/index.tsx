"use client";
import Link from "next/link";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { ShoppingCart, ArrowRight, Package } from "lucide-react";
import { Card } from "@/components/ui/card-badge";
import { Button } from "@/components/ui/button";
import { formatMoney, intlLocale } from "@/lib/utils";
import { StatusBadge } from "@/components/shared/states";
import type { Product, VendorListing } from "@/types/domain";

export interface ProductWithOffers extends Product {
  image?: string;
  offers?: VendorListing[];
  /** Public catalog only exposes the variant id and default flag. */
  variants?: { id: string; isDefault: boolean }[];
}

const FALLBACK_IMAGES = [
  "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1581858726788-75bc0f6a952d?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1562259949-e8e7689d7828?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=80",
];

export function fallbackImage(seed: string): string {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return FALLBACK_IMAGES[h % FALLBACK_IMAGES.length];
}

export function ProductCard({ product, onAdd, adding }: { product: ProductWithOffers; onAdd?: (p: ProductWithOffers) => void; adding?: boolean }) {
  const t = useTranslations("catalog");
  const locale = useLocale();
  const intl = intlLocale(locale);
  const offers = product.offers ?? [];
  const cheapest = offers.length
    ? offers.reduce((a, b) => (Number(a.price) <= Number(b.price) ? a : b))
    : undefined;
  const img = product.image ?? fallbackImage(product.id + product.name);

  return (
    <Card className="group overflow-hidden transition-shadow hover:shadow-lg">
      <Link href={`/${locale}/products/${product.id}`} className="relative block aspect-[4/3] overflow-hidden bg-muted" aria-label={product.name}>
        <Image
          src={img}
          alt={product.name}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <span className="absolute start-3 top-3">
          <StatusBadge status={product.status} />
        </span>
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <Link href={`/${locale}/products/${product.id}`} className="font-semibold leading-snug hover:text-primary">
          {product.name}
        </Link>
        {cheapest ? (
          <p className="text-sm text-muted-foreground">
            {t("fromPrice")}{" "}
            <span className="font-bold text-foreground">{formatMoney(cheapest.price, cheapest.currency, intl)}</span>{" "}
            <span className="text-xs">({cheapest.currency})</span>
          </p>
        ) : (
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Package className="size-3.5" aria-hidden /> {t("inStockHint")}
          </p>
        )}
        <div className="mt-auto flex gap-2 pt-2">
          <Button asChild variant="outline" className="flex-1">
            <Link href={`/${locale}/products/${product.id}`}>
              {t("viewProduct")} <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden />
            </Link>
          </Button>
          {cheapest && onAdd ? (
            <Button type="button" loading={adding} onClick={() => onAdd(product)} aria-label={`${t("addToCart")}: ${product.name}`}>
              <ShoppingCart className="size-4" aria-hidden />
              <span className="hidden sm:inline">{t("addToCart")}</span>
            </Button>
          ) : null}
        </div>
      </div>
    </Card>
  );
}
