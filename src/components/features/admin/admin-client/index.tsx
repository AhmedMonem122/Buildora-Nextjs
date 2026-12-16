"use client";
import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations, useLocale } from "next-intl";
import { toast } from "sonner";
import { ShieldAlert, Ticket, Ban, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { adminApi, couponsApi } from "@/lib/api/social";
import { ApiError } from "@/lib/api/errors";
import { EmptyState, ErrorState, StatusBadge, TableSkeleton } from "@/components/shared/states";
import { formatDateTime, formatMoney, intlLocale } from "@/lib/utils";
import { usePermission, PLATFORM_ADMIN_MANAGE } from "@/hooks/use-permission";

function isForbiddenError(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 403 || error.status === 401);
}

function ReadOnlyBanner() {
  const t = useTranslations("admin");
  return (
    <p role="note" className="mb-5 flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
      <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden /> {t("readOnly")}
    </p>
  );
}

export function AdminDashboard() {
  const t = useTranslations("admin");
  const tStates = useTranslations("states");
  const q = useQuery({ queryKey: ["admin", "dashboard"], queryFn: () => adminApi.dashboard(), retry: false });
  if (q.isPending) return <TableSkeleton rows={4} />;
  if (q.isError) return isForbiddenError(q.error) ? (<><ReadOnlyBanner /><ErrorState message={tStates("forbiddenSub")} /></>) : <ErrorState onRetry={() => void q.refetch()} />;
  const data = q.data as Record<string, unknown>;
  const entries = Object.entries(data).filter(([, v]) => typeof v === "number" || typeof v === "string");
  return (
    <div className="space-y-6">
      <ReadOnlyBanner />
      {entries.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {entries.slice(0, 8).map(([k, v]) => (
            <Card key={k} className="p-5">
              <p className="text-sm capitalize text-muted-foreground">{k.replace(/([A-Z])/g, " $1")}</p>
              <p className="mt-1 text-2xl font-bold">{String(v)}</p>
            </Card>
          ))}
        </div>
      ) : (
        <Card><CardContent className="pt-6"><pre className="max-h-96 overflow-auto rounded-lg bg-muted p-4 text-xs" dir="ltr">{JSON.stringify(data, null, 2)}</pre></CardContent></Card>
      )}
      <p className="text-xs text-muted-foreground">{t("dashboard")} · platform.admin.view</p>
    </div>
  );
}

export function AdminUsers() {
  const t = useTranslations("admin");
  const tStates = useTranslations("states");
  const tc = useTranslations("common");
  const locale = useLocale();
  const intl = intlLocale(locale);
  const queryClient = useQueryClient();
  const canManage = usePermission(PLATFORM_ADMIN_MANAGE);
  const q = useQuery({ queryKey: ["admin", "users"], queryFn: () => adminApi.users(), retry: false });
  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
  const suspend = useMutation({
    mutationFn: (id: string) => adminApi.suspendUser(id),
    onSuccess: () => { toast.success(t("suspended")); invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed."),
  });
  const reactivate = useMutation({
    mutationFn: (id: string) => adminApi.reactivateUser(id),
    onSuccess: () => { toast.success(t("reactivated")); invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed."),
  });

  if (q.isPending) return <TableSkeleton />;
  if (q.isError) return (<><ReadOnlyBanner /><ErrorState message={isForbiddenError(q.error) ? tStates("forbiddenSub") : undefined} onRetry={isForbiddenError(q.error) ? undefined : () => void q.refetch()} /></>);
  if (!q.data?.length) return <><ReadOnlyBanner /><EmptyState title={t("users")} /></>;
  return (
    <div>
      <ReadOnlyBanner />
      <div className="overflow-hidden rounded-xl border bg-card">
        <Table>
          <TableHeader><TableRow><TableHead>{tc("name")}</TableHead><TableHead>{tc("email")}</TableHead><TableHead>{tc("status")}</TableHead><TableHead>{tc("created")}</TableHead>{canManage ? <TableHead>{tc("actions")}</TableHead> : null}</TableRow></TableHeader>
          <TableBody>
            {q.data.map((u) => (
              <TableRow key={u.id}>
                <TableCell className="font-medium">{u.firstName} {u.lastName}</TableCell>
                <TableCell dir="ltr">{u.email}</TableCell>
                <TableCell><StatusBadge status={u.status} /></TableCell>
                <TableCell>{formatDateTime(u.createdAt, intl)}</TableCell>
                {canManage ? (
                  <TableCell>
                    {u.status === "SUSPENDED" ? (
                      <Button type="button" variant="outline" size="sm" loading={reactivate.isPending} onClick={() => reactivate.mutate(u.id)}><CheckCircle2 className="size-4" aria-hidden /> {t("reactivate")}</Button>
                    ) : (
                      <Button type="button" variant="outline" size="sm" loading={suspend.isPending} onClick={() => suspend.mutate(u.id)}><Ban className="size-4" aria-hidden /> {t("suspend")}</Button>
                    )}
                  </TableCell>
                ) : null}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function AdminGenericTable({ title, queryKey, fetcher }: { title: string; queryKey: string; fetcher: () => Promise<Record<string, unknown>[]> }) {
  const tStates = useTranslations("states");
  const q = useQuery({ queryKey: ["admin", queryKey], queryFn: fetcher, retry: false });
  if (q.isPending) return <TableSkeleton />;
  if (q.isError) return (<><ReadOnlyBanner /><ErrorState message={isForbiddenError(q.error) ? tStates("forbiddenSub") : undefined} onRetry={isForbiddenError(q.error) ? undefined : () => void q.refetch()} /></>);
  if (!q.data?.length) return (<><ReadOnlyBanner /><EmptyState title={title} /></>);
  const sample = q.data[0] as Record<string, unknown>;
  const cols = Object.keys(sample).slice(0, 6);
  return (
    <div>
      <ReadOnlyBanner />
      <div className="overflow-hidden rounded-xl border bg-card">
        <Table>
          <TableHeader><TableRow>{cols.map((c) => <TableHead key={c} className="capitalize">{c}</TableHead>)}</TableRow></TableHeader>
          <TableBody>
            {q.data.map((row, i) => (
              <TableRow key={String(row.id ?? i)}>
                {cols.map((c) => {
                  const v = row[c];
                  return <TableCell key={c} className="max-w-48 truncate">{typeof v === "string" && (v.includes("T") && !Number.isNaN(Date.parse(v))) ? formatDateTime(v, intlLocale("en")) : String(v ?? "—")}</TableCell>;
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

export function AdminOrders() { return <AdminGenericTable title={useTranslations("admin")("orders")} queryKey="orders" fetcher={() => adminApi.orders()} />; }
export function AdminPayments() { return <AdminGenericTable title={useTranslations("admin")("payments")} queryKey="payments" fetcher={() => adminApi.payments()} />; }
export function AdminRefunds() { return <AdminGenericTable title={useTranslations("admin")("refunds")} queryKey="refunds" fetcher={() => adminApi.refunds()} />; }
export function AdminShipments() { return <AdminGenericTable title={useTranslations("admin")("shipments")} queryKey="shipments" fetcher={() => adminApi.shipments()} />; }
export function AdminSecurity() { return <AdminGenericTable title={useTranslations("admin")("security")} queryKey="security" fetcher={() => adminApi.securityEvents()} />; }

export function AdminVendors() {
  const t = useTranslations("admin");
  const tStates = useTranslations("states");
  const tc = useTranslations("common");
  const q = useQuery({ queryKey: ["admin", "vendors"], queryFn: () => adminApi.vendors(), retry: false });
  if (q.isPending) return <TableSkeleton />;
  if (q.isError) return (<><ReadOnlyBanner /><ErrorState message={isForbiddenError(q.error) ? tStates("forbiddenSub") : undefined} /></>);
  if (!q.data?.length) return (<><ReadOnlyBanner /><EmptyState title={t("vendors")} /></>);
  return (
    <div>
      <ReadOnlyBanner />
      <div className="overflow-hidden rounded-xl border bg-card">
        <Table>
          <TableHeader><TableRow><TableHead>{tc("name")}</TableHead><TableHead>Slug</TableHead><TableHead>{tc("status")}</TableHead><TableHead>{tc("email")}</TableHead></TableRow></TableHeader>
          <TableBody>
            {q.data.map((v) => (
              <TableRow key={v.id}>
                <TableCell className="font-medium">{v.name}</TableCell>
                <TableCell dir="ltr">{v.slug}</TableCell>
                <TableCell><StatusBadge status={v.status} /></TableCell>
                <TableCell dir="ltr">{v.contactEmail ?? "—"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

export function AdminCoupons() {
  const t = useTranslations("admin");
  const tc = useTranslations("common");
  const queryClient = useQueryClient();
  const canManage = usePermission(PLATFORM_ADMIN_MANAGE);
  const q = useQuery({ queryKey: ["coupons"], queryFn: () => couponsApi.list(), retry: false });
  const [form, setForm] = React.useState({ code: "", discountType: "PERCENTAGE" as "PERCENTAGE" | "FIXED_AMOUNT", discountValue: "", maxRedemptions: "", perUserLimit: "" });
  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ["coupons"] });
  const create = useMutation({
    mutationFn: () => couponsApi.create({
      code: form.code.toUpperCase(),
      discountType: form.discountType,
      discountValue: Number(form.discountValue),
      maxRedemptions: form.maxRedemptions ? Number(form.maxRedemptions) : null,
      perUserLimit: form.perUserLimit ? Number(form.perUserLimit) : null,
    }),
    onSuccess: () => { toast.success(t("couponCreated")); invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed."),
  });
  const off = useMutation({
    mutationFn: (id: string) => couponsApi.deactivate(id),
    onSuccess: () => { toast.success(t("couponOff")); invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed."),
  });

  return (
    <div className="space-y-6">
      <ReadOnlyBanner />
      {canManage ? (
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Ticket className="size-5" aria-hidden /> {t("newCoupon")}</CardTitle><CardDescription>platform.admin.manage</CardDescription></CardHeader>
          <CardContent>
            <form onSubmit={(e) => { e.preventDefault(); create.mutate(); }} className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2"><Label htmlFor="c-code">{t("code")} *</Label><Input id="c-code" dir="ltr" required value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))} /></div>
              <div className="space-y-2"><Label htmlFor="c-type">{t("discountType")}</Label>
                <select id="c-type" value={form.discountType} onChange={(e) => setForm((f) => ({ ...f, discountType: e.target.value as never }))} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                  <option value="PERCENTAGE">{t("percentage")}</option>
                  <option value="FIXED_AMOUNT">{t("fixed")}</option>
                </select>
              </div>
              <div className="space-y-2"><Label htmlFor="c-value">{t("discountValue")} *</Label><Input id="c-value" type="number" min="0" step="0.01" dir="ltr" required value={form.discountValue} onChange={(e) => setForm((f) => ({ ...f, discountValue: e.target.value }))} /></div>
              <div className="space-y-2"><Label htmlFor="c-max">{tc("optional")}: max</Label><Input id="c-max" type="number" min="1" dir="ltr" value={form.maxRedemptions} onChange={(e) => setForm((f) => ({ ...f, maxRedemptions: e.target.value }))} /></div>
              <div className="space-y-2"><Label htmlFor="c-per">{tc("optional")}: /user</Label><Input id="c-per" type="number" min="1" dir="ltr" value={form.perUserLimit} onChange={(e) => setForm((f) => ({ ...f, perUserLimit: e.target.value }))} /></div>
              <div className="flex items-end"><Button type="submit" loading={create.isPending} disabled={create.isPending || !form.code.trim() || !form.discountValue}>{t("newCoupon")}</Button></div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {q.isPending ? <TableSkeleton /> : q.isError ? <ErrorState onRetry={() => void q.refetch()} /> : !q.data?.length ? (
        <EmptyState title={t("coupons")} />
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card">
          <Table>
            <TableHeader><TableRow><TableHead>{t("code")}</TableHead><TableHead>{t("discountType")}</TableHead><TableHead>{t("discountValue")}</TableHead><TableHead>{tc("status")}</TableHead>{canManage ? <TableHead>{tc("actions")}</TableHead> : null}</TableRow></TableHeader>
            <TableBody>
              {q.data.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="font-mono font-semibold" dir="ltr">{c.code}</TableCell>
                  <TableCell>{c.discountType === "PERCENTAGE" ? t("percentage") : t("fixed")}</TableCell>
                  <TableCell>{c.discountType === "PERCENTAGE" ? `${c.discountValue}%` : formatMoney(c.discountValue, "USD", intlLocale("en"))}</TableCell>
                  <TableCell><StatusBadge status={c.status} /></TableCell>
                  {canManage ? (
                    <TableCell><Button type="button" variant="outline" size="sm" loading={off.isPending} onClick={() => off.mutate(c.id)}>{t("deactivateCoupon")}</Button></TableCell>
                  ) : null}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
