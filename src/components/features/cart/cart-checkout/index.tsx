"use client";
import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations, useLocale } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Trash2, Minus, Plus, ShoppingCart, CreditCard, Ticket, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card-badge";
import { cartApi, ordersApi, paymentsApi } from "@/lib/api/commerce";
import { ListSkeleton, EmptyState, ErrorState } from "@/components/shared/states";
import { formatDateTime, intlLocale, truncateId } from "@/lib/utils";

export function CartClient() {
  const t = useTranslations("cart");
  const tNav = useTranslations("nav");
  const tc = useTranslations("common");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const cart = useQuery({ queryKey: ["cart"], queryFn: () => cartApi.get() });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["cart"] });
  };
  const update = useMutation({
    mutationFn: (v: { itemId: string; quantity: number }) => cartApi.updateItem(v.itemId, v.quantity),
    onSuccess: () => { toast.success(t("updated")); invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : tc("actionFailed")),
  });
  const remove = useMutation({
    mutationFn: (itemId: string) => cartApi.removeItem(itemId),
    onSuccess: () => { toast.success(t("removed")); invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : tc("actionFailed")),
  });
  const clear = useMutation({
    mutationFn: () => cartApi.clear(),
    onSuccess: () => { toast.success(t("cleared")); invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : tc("actionFailed")),
  });

  if (cart.isPending) return <ListSkeleton rows={3} />;
  if (cart.isError) return <ErrorState onRetry={() => void cart.refetch()} />;
  const items = cart.data?.items ?? [];
  if (!items.length) {
    return (
      <EmptyState
        title={t("empty")}
        sub={t("emptySub")}
        action={<Button asChild><Link href={`/${locale}/products`}>{tNav("products")}</Link></Button>}
      />
    );
  }
  return (
    <div className="space-y-4">
      <ul className="space-y-3">
        {items.map((item) => (
          <li key={item.id} className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-4">
            <span className="flex size-11 items-center justify-center rounded-lg bg-muted">
              <ShoppingCart className="size-5 text-muted-foreground" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{t("listingId")}: <span className="font-mono text-xs" dir="ltr">{truncateId(item.listingId)}</span></p>
              <p className="text-xs text-muted-foreground">{t("quantity")}: {item.quantity}</p>
            </div>
            <div className="flex items-center gap-1" aria-label={t("quantity")}>
              <Button type="button" variant="outline" size="icon" aria-label={tc("decrease")} disabled={update.isPending || item.quantity <= 1} onClick={() => update.mutate({ itemId: item.id, quantity: item.quantity - 1 })}>
                <Minus className="size-4" aria-hidden />
              </Button>
              <span className="w-10 text-center font-semibold" aria-live="polite">{item.quantity}</span>
              <Button type="button" variant="outline" size="icon" aria-label={tc("increase")} disabled={update.isPending} onClick={() => update.mutate({ itemId: item.id, quantity: item.quantity + 1 })}>
                <Plus className="size-4" aria-hidden />
              </Button>
            </div>
            <Button type="button" variant="ghost" size="icon" aria-label={t("remove")} disabled={remove.isPending} onClick={() => remove.mutate(item.id)}>
              <Trash2 className="size-4 text-destructive" aria-hidden />
            </Button>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button type="button" variant="outline" loading={clear.isPending} disabled={clear.isPending} onClick={() => clear.mutate()}>
          <Trash2 className="size-4" aria-hidden /> {t("clear")}
        </Button>
        <Button asChild size="lg">
          <Link href={`/${locale}/checkout`}>{t("checkout")} →</Link>
        </Button>
      </div>
    </div>
  );
}

export function CheckoutClient() {
  const t = useTranslations("checkout");
  const tCart = useTranslations("cart");
  const tOrders = useTranslations("orders");
  const tc = useTranslations("common");
  const locale = useLocale();
  const intl = intlLocale(locale);
  const router = useRouter();
  const queryClient = useQueryClient();
  const [coupon, setCoupon] = React.useState("");
  const [placedOrderId, setPlacedOrderId] = React.useState<string | null>(null);

  const cart = useQuery({ queryKey: ["cart"], queryFn: () => cartApi.get() });
  const place = useMutation({
    mutationFn: () => ordersApi.checkout(coupon.trim() || undefined),
    onSuccess: (order) => {
      toast.success(t("placed"));
      setPlacedOrderId(order.id);
      void queryClient.invalidateQueries({ queryKey: ["cart"] });
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : t("placeFailed")),
  });
  const pay = useMutation({
    mutationFn: (orderId: string) => paymentsApi.capture(orderId, `demo-${orderId}-${Date.now()}`),
    onSuccess: () => {
      toast.success(t("paid"));
      router.push(`/${locale}/orders/${placedOrderId}`);
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : t("payFailed")),
  });

  const items = cart.data?.items ?? [];
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <Card>
        <CardHeader><CardTitle>{t("summary")}</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          {cart.isPending ? (
            <ListSkeleton rows={2} />
          ) : cart.isError ? (
            <ErrorState onRetry={() => void cart.refetch()} />
          ) : items.length === 0 && !placedOrderId ? (
            <EmptyState title={tCart("empty")} />
          ) : (
            <ul className="space-y-2 text-sm">
              {items.map((i) => (
                <li key={i.id} className="flex justify-between gap-3">
                  <span className="font-mono text-xs" dir="ltr">{truncateId(i.listingId)} × {i.quantity}</span>
                  <span className="text-muted-foreground">{tc("quantity")}: {i.quantity}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="text-xs text-muted-foreground">{formatDateTime(new Date(), intl)} · {t("currencyNote")}</p>
          <div className="space-y-2 border-t pt-4">
            <Label htmlFor="coupon">{t("coupon")} <span className="text-muted-foreground">({tc("optional")})</span></Label>
            <div className="relative">
              <Ticket className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input id="coupon" value={coupon} onChange={(e) => setCoupon(e.target.value)} placeholder="WELCOME10" className="ps-9" dir="ltr" />
            </div>
            <p className="text-xs text-muted-foreground">{t("applyNote")}</p>
          </div>
        </CardContent>
      </Card>

      <Card className="h-fit">
        <CardContent className="space-y-3 pt-6">
          <p className="text-sm text-muted-foreground">{t("paymentNote")}</p>
          {!placedOrderId ? (
            <Button type="button" size="lg" className="w-full" loading={place.isPending} disabled={place.isPending || cart.isPending} onClick={() => place.mutate()}>
              {place.isPending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
              {place.isPending ? tc("loading") : t("placeOrder")}
            </Button>
          ) : (
            <div className="space-y-3">
              <p role="status" className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200">
                {t("placed")} <span className="font-mono text-xs" dir="ltr">{truncateId(placedOrderId)}</span>
              </p>
              <Button type="button" size="lg" className="w-full" loading={pay.isPending} disabled={pay.isPending} onClick={() => pay.mutate(placedOrderId)}>
                <CreditCard className="size-4" aria-hidden />
                {pay.isPending ? t("paying") : t("pay")}
              </Button>
              <Button asChild variant="outline" className="w-full">
                <Link href={`/${locale}/orders/${placedOrderId}`}>{tOrders("detail")}</Link>
              </Button>
            </div>
          )}
          <p className="text-xs text-muted-foreground">{t("sub")}</p>
        </CardContent>
      </Card>
    </div>
  );
}
