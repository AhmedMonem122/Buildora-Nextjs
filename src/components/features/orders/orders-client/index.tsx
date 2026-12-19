"use client";
import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations, useLocale } from "next-intl";
import Link from "next/link";
import { toast } from "sonner";
import { Star, XCircle, RotateCcw, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label, Textarea } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ordersApi, paymentsApi } from "@/lib/api/commerce";
import { reviewsApi } from "@/lib/api/social";
import { EmptyState, ErrorState, StatusBadge, TableSkeleton, ListSkeleton } from "@/components/shared/states";
import { formatDateTime, formatMoney, intlLocale, truncateId } from "@/lib/utils";

export function OrdersList() {
  const t = useTranslations("orders");
  const tc = useTranslations("common");
  const locale = useLocale();
  const intl = intlLocale(locale);
  const q = useQuery({ queryKey: ["orders"], queryFn: () => ordersApi.list() });
  if (q.isPending) return <TableSkeleton />;
  if (q.isError) return <ErrorState onRetry={() => void q.refetch()} />;
  if (!q.data?.length) return <EmptyState title={t("empty")} sub={t("emptySub")} />;
  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{tc("id")}</TableHead>
            <TableHead>{tc("status")}</TableHead>
            <TableHead>{tc("total")}</TableHead>
            <TableHead>{tc("created")}</TableHead>
            <TableHead><span className="sr-only">{tc("actions")}</span></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {q.data.map((o) => (
            <TableRow key={o.id}>
              <TableCell className="font-mono text-xs" dir="ltr">{truncateId(o.id)}</TableCell>
              <TableCell><StatusBadge status={o.status} /></TableCell>
              <TableCell>{o.total ? formatMoney(o.total, o.currency, intl) : "—"}</TableCell>
              <TableCell>{formatDateTime(o.createdAt, intl)}</TableCell>
              <TableCell>
                <Button asChild variant="outline" size="sm"><Link href={`/${locale}/orders/${o.id}`}>{t("detail")}</Link></Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export function OrderDetail({ id }: { id: string }) {
  const t = useTranslations("orders");
  const tCheckout = useTranslations("checkout");
  const tc = useTranslations("common");
  const ts = useTranslations("social");
  const locale = useLocale();
  const intl = intlLocale(locale);
  const queryClient = useQueryClient();
  const q = useQuery({ queryKey: ["orders", id], queryFn: () => ordersApi.get(id) });
  const [reviewFor, setReviewFor] = React.useState<string | null>(null);
  const [rating, setRating] = React.useState(5);
  const [comment, setComment] = React.useState("");

  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ["orders", id] });
  const cancel = useMutation({
    mutationFn: () => ordersApi.cancel(id),
    onSuccess: () => { toast.success(t("cancelled")); invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : tc("actionFailed")),
  });
  const pay = useMutation({
    mutationFn: () => paymentsApi.capture(id, `demo-${id}-${Date.now()}`),
    onSuccess: () => { toast.success(tCheckout("paid")); invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : tc("actionFailed")),
  });
  const refund = useMutation({
    mutationFn: () => paymentsApi.refund(id),
    onSuccess: () => { toast.success(t("refunded")); invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : tc("actionFailed")),
  });
  const submitReview = useMutation({
    mutationFn: () => reviewsApi.create(reviewFor!, { rating, comment: comment || undefined }),
    onSuccess: () => { toast.success(ts("reviewSent")); setReviewFor(null); setComment(""); invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : tc("actionFailed")),
  });

  if (q.isPending) return <ListSkeleton rows={4} />;
  if (q.isError) return <ErrorState onRetry={() => void q.refetch()} />;
  const o = q.data;
  const canCancel = o.status === "PENDING";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-mono text-sm" dir="ltr">{o.id}</span>
        <StatusBadge status={o.status} />
        {o.total ? <span className="text-lg font-bold">{formatMoney(o.total, o.currency, intl)}</span> : null}
        <div className="ms-auto flex flex-wrap gap-2">
          {o.status === "PENDING" ? (
            <Button type="button" loading={pay.isPending} onClick={() => pay.mutate()}><CreditCard className="size-4" aria-hidden /> {tCheckout("pay")}</Button>
          ) : null}
          {canCancel ? (
            <Button type="button" variant="outline" loading={cancel.isPending} onClick={() => cancel.mutate()}>
              <XCircle className="size-4" aria-hidden /> {t("cancel")}
            </Button>
          ) : null}
          <Button type="button" variant="outline" loading={refund.isPending} onClick={() => refund.mutate()}>
            <RotateCcw className="size-4" aria-hidden /> {t("refund")}
          </Button>
        </div>
      </div>
      {canCancel ? <p className="text-xs text-muted-foreground">{t("cancelNote")} · {t("refundNote")}</p> : null}

      <Card>
        <CardHeader><CardTitle>{t("items")}</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow>
              <TableHead>{t("product")}</TableHead><TableHead>{tc("quantity")}</TableHead>
              <TableHead>{t("unitPrice")}</TableHead><TableHead>{t("lineTotal")}</TableHead><TableHead>{ts("reviews")}</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {(o.items ?? []).map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{item.productName ?? truncateId(item.listingId)}</TableCell>
                  <TableCell>{item.quantity}</TableCell>
                  <TableCell>{formatMoney(item.unitPrice, o.currency, intl)}</TableCell>
                  <TableCell>{item.lineTotal ? formatMoney(item.lineTotal, o.currency, intl) : "—"}</TableCell>
                  <TableCell>
                    <Button type="button" variant="ghost" size="sm" onClick={() => setReviewFor(item.id)}>
                      <Star className="size-4" aria-hidden /> {ts("writeReview")}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <dl className="mt-4 space-y-1 border-t pt-4 text-sm">
            {o.productSubtotal ? <div className="flex justify-between"><dt>{tc("subtotal")}</dt><dd>{formatMoney(o.productSubtotal, o.currency, intl)}</dd></div> : null}
            {o.discountTotal ? <div className="flex justify-between"><dt>{t("discount")}</dt><dd>−{formatMoney(o.discountTotal, o.currency, intl)}</dd></div> : null}
            {o.shippingTotal ? <div className="flex justify-between"><dt>{t("shippingFee")}</dt><dd>{formatMoney(o.shippingTotal, o.currency, intl)}</dd></div> : null}
            {o.total ? <div className="flex justify-between font-bold"><dt>{tc("total")}</dt><dd>{formatMoney(o.total, o.currency, intl)}</dd></div> : null}
          </dl>
        </CardContent>
      </Card>

      {(o.vendorOrders ?? []).length > 0 ? (
        <Card>
          <CardHeader><CardTitle>{t("vendorOrders")}</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {o.vendorOrders!.map((v) => (
              <div key={v.id} className="flex flex-wrap items-center gap-3 rounded-lg border p-3 text-sm">
                <span className="font-mono text-xs" dir="ltr">{truncateId(v.vendorId)}</span>
                <StatusBadge status={v.status} />
                {v.shipment ? <span className="text-muted-foreground">{v.shipment.carrier ?? ""} {v.shipment.trackingNumber ?? ""}</span> : null}
                <span className="ms-auto">{v.total ? formatMoney(v.total, v.currency ?? o.currency, intl) : ""}</span>
              </div>
            ))}
            <p className="text-xs text-muted-foreground">{t("commissionNote")}</p>
          </CardContent>
        </Card>
      ) : null}

      <Dialog open={reviewFor !== null} onOpenChange={(v) => !v && setReviewFor(null)}>
        <DialogContent closeLabel={tc("close")}>
          <DialogHeader><DialogTitle>{ts("writeReview")}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="rating">{ts("rating")}: {rating}/5</Label>
              <div className="mt-2 flex gap-1" role="radiogroup" aria-label={ts("rating")}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n}/5`} onClick={() => setRating(n)} className="cursor-pointer rounded p-1 hover:bg-accent">
                    <Star className={n <= rating ? "size-6 fill-amber-400 text-amber-400" : "size-6 text-muted-foreground"} aria-hidden />
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="comment">{ts("comment")}</Label>
              <Textarea id="comment" value={comment} onChange={(e) => setComment(e.target.value)} rows={3} />
            </div>
            <Button type="button" className="w-full" loading={submitReview.isPending} disabled={submitReview.isPending} onClick={() => submitReview.mutate()}>
              {ts("submitReview")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
