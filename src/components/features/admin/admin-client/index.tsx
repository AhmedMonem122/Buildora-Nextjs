"use client";
import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations, useLocale } from "next-intl";
import { toast } from "sonner";
import { ShieldAlert, Ticket, Ban, CheckCircle2, ShieldCheck, UserCog } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { adminApi, couponsApi } from "@/lib/api/social";
import { ApiError } from "@/lib/api/errors";
import { EmptyState, ErrorState, FormSkeleton, StatusBadge, TableSkeleton } from "@/components/shared/states";
import { formatDateTime, formatMoney, intlLocale } from "@/lib/utils";
import { usePermission, PLATFORM_ADMIN_MANAGE, PLATFORM_USERS_MANAGE } from "@/hooks/use-permission";
import { useAuth } from "@/providers/auth-provider";
import type { AdminUserRow } from "@/types/domain";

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

const METRIC_KEYS = ["users", "vendors", "orders", "payments", "refunds", "shipments", "coupons", "securityEvents", "zeroStockListings"] as const;

export function AdminDashboard() {
  const t = useTranslations("admin");
  const tStates = useTranslations("states");
  const q = useQuery({ queryKey: ["admin", "dashboard"], queryFn: () => adminApi.dashboard(), retry: false });
  if (q.isPending) return <TableSkeleton rows={4} />;
  if (q.isError) return isForbiddenError(q.error) ? (<><ReadOnlyBanner /><ErrorState message={tStates("forbiddenSub")} /></>) : <ErrorState onRetry={() => void q.refetch()} />;

  const raw = (q.data ?? {}) as Record<string, unknown>;
  const metricsSource = raw.metrics && typeof raw.metrics === "object" ? (raw.metrics as Record<string, unknown>) : raw;
  const entries: { key: string; value: string | number }[] = [];
  for (const key of METRIC_KEYS) {
    const v = raw[key] !== undefined ? raw[key] : metricsSource[key];
    if (typeof v === "number" || typeof v === "string") {
      entries.push({ key, value: v });
    } else if (v && typeof v === "object" && "value" in (v as Record<string, unknown>)) {
      const value = (v as Record<string, unknown>).value;
      if (typeof value === "number" || typeof value === "string") entries.push({ key, value });
    }
  }

  return (
    <div className="space-y-6">
      <ReadOnlyBanner />
      {entries.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {entries.map((e) => (
            <Card key={e.key} className="p-5">
              <p className="text-sm text-muted-foreground">{t(`metrics.${e.key}` as never)}</p>
              <p className="mt-1 text-2xl font-bold">{String(e.value)}</p>
            </Card>
          ))}
        </div>
      ) : (
        <Card><CardContent className="pt-6"><p className="text-sm text-muted-foreground">{t("metrics.zeroStockListings")}: 0</p></CardContent></Card>
      )}
    </div>
  );
}

function UserRolesDialog({ user, actorId, onClose }: { user: AdminUserRow; actorId: string; onClose: () => void }) {
  const t = useTranslations("admin");
  const tc = useTranslations("common");
  const tStates = useTranslations("states");
  const queryClient = useQueryClient();
  const rolesQ = useQuery({ queryKey: ["admin", "user-roles", user.id], queryFn: () => adminApi.userRoles(user.id), retry: false });
  const availableQ = useQuery({ queryKey: ["admin", "platform-roles"], queryFn: () => adminApi.platformRoles(), retry: false });
  const [confirm, setConfirm] = React.useState<{ kind: "assign" | "remove"; roleKey: string } | null>(null);

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["admin", "user-roles", user.id] });
    void queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
  };
  const assign = useMutation({
    mutationFn: (roleKey: string) => adminApi.assignRole(user.id, roleKey),
    onSuccess: () => { toast.success(t("roleAssigned")); setConfirm(null); invalidate(); },
    onError: (e) => { toast.error(e instanceof Error ? e.message : tc("actionFailed")); setConfirm(null); },
  });
  const remove = useMutation({
    mutationFn: (roleKey: string) => adminApi.removeRole(user.id, roleKey),
    onSuccess: () => { toast.success(t("roleRemoved")); setConfirm(null); invalidate(); },
    onError: (e) => { toast.error(e instanceof Error ? e.message : tc("actionFailed")); setConfirm(null); },
  });

  const fullName = `${user.firstName} ${user.lastName}`.trim();
  const isSelf = actorId === user.id;
  const busy = assign.isPending || remove.isPending;
  const forbidden = isForbiddenError(rolesQ.error) || isForbiddenError(availableQ.error);
  const assigned = rolesQ.data?.platformRoles ?? [];
  const assignedKeys = new Set(assigned.map((r) => r.platformRole.key));
  const available = availableQ.data ?? [];
  const effective = Array.from(
    new Set(assigned.flatMap((r) => r.platformRole.permissions.map((p) => p.platformPermission.key))),
  ).sort();

  return (
    <Dialog open onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="max-h-[85dvh] max-w-xl overflow-y-auto" closeLabel={tc("close")}>
        <DialogHeader>
          <DialogTitle>{t("rolesFor", { name: fullName })}</DialogTitle>
          <DialogDescription dir="ltr">{user.email}</DialogDescription>
        </DialogHeader>

        {isSelf ? (
          <p role="note" className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
            {t("selfRolesNote")}
          </p>
        ) : null}

        {forbidden ? (
          <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {t("rolesForbidden")}
          </p>
        ) : rolesQ.isPending || availableQ.isPending ? (
          <FormSkeleton />
        ) : rolesQ.isError || availableQ.isError ? (
          <ErrorState onRetry={() => { void rolesQ.refetch(); void availableQ.refetch(); }} message={tStates("errorSub")} />
        ) : (
          <div className="space-y-5">
            <section className="space-y-2">
              <h3 className="text-sm font-semibold">{t("assignedRoles")}</h3>
              {assigned.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t("noAssignedRoles")}</p>
              ) : (
                <ul className="space-y-2">
                  {assigned.map((a) => (
                    <li key={a.platformRole.key} className="flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2 text-sm">
                      <span className="font-medium">{a.platformRole.name}</span>
                      <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs" dir="ltr">{a.platformRole.key}</span>
                      {!isSelf ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="ms-auto"
                          disabled={busy}
                          onClick={() => setConfirm({ kind: "remove", roleKey: a.platformRole.key })}
                        >
                          {t("removeRole")}
                        </Button>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="space-y-2">
              <h3 className="text-sm font-semibold">{t("effectivePermissions")}</h3>
              {effective.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t("noPermissions")}</p>
              ) : (
                <ul className="flex flex-wrap gap-1.5">
                  {effective.map((key) => (
                    <li key={key} className="rounded-full bg-secondary px-2.5 py-0.5 font-mono text-xs" dir="ltr">{key}</li>
                  ))}
                </ul>
              )}
            </section>

            {!isSelf ? (
              <section className="space-y-2">
                <h3 className="text-sm font-semibold">{t("availableRoles")}</h3>
                {available.length === 0 ? (
                  <p className="text-sm text-muted-foreground">{t("noPlatformRoles")}</p>
                ) : (
                  <ul className="space-y-2">
                    {available.map((role) => {
                      const already = assignedKeys.has(role.key);
                      return (
                        <li key={role.id} className="rounded-lg border px-3 py-2 text-sm">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-medium">{role.name}</span>
                            <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs" dir="ltr">{role.key}</span>
                            <span className="text-xs text-muted-foreground">
                              {t("rolePermissionsCount", { count: role.permissions.length })}
                            </span>
                            {already ? (
                              <span className="ms-auto inline-flex items-center gap-1 text-xs text-emerald-700 dark:text-emerald-300">
                                <ShieldCheck className="size-3.5" aria-hidden /> {t("assignedRoles")}
                              </span>
                            ) : (
                              <Button type="button" variant="outline" size="sm" className="ms-auto" disabled={busy} onClick={() => setConfirm({ kind: "assign", roleKey: role.key })}>
                                {t("assignRole")}
                              </Button>
                            )}
                          </div>
                          {role.description ? <p className="mt-1 text-xs text-muted-foreground">{role.description}</p> : null}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            ) : null}

            {confirm ? (
              <div role="alertdialog" aria-label={tc("confirm")} className="space-y-3 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm">
                <p>
                  {confirm.kind === "assign"
                    ? t("confirmAssign", { role: confirm.roleKey, name: fullName })
                    : t("confirmRemove", { role: confirm.roleKey, name: fullName })}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant={confirm.kind === "remove" ? "destructive" : "default"}
                    size="sm"
                    loading={busy}
                    disabled={busy}
                    onClick={() => (confirm.kind === "assign" ? assign.mutate(confirm.roleKey) : remove.mutate(confirm.roleKey))}
                  >
                    {tc("confirm")}
                  </Button>
                  <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => setConfirm(null)}>
                    {tc("cancel")}
                  </Button>
                </div>
              </div>
            ) : null}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function AdminUsers() {
  const t = useTranslations("admin");
  const tStates = useTranslations("states");
  const tc = useTranslations("common");
  const locale = useLocale();
  const intl = intlLocale(locale);
  const queryClient = useQueryClient();
  const { user: actor } = useAuth();
  const canManage = usePermission(PLATFORM_ADMIN_MANAGE);
  const canManageRoles = usePermission(PLATFORM_USERS_MANAGE);
  const [selected, setSelected] = React.useState<AdminUserRow | null>(null);
  const q = useQuery({ queryKey: ["admin", "users"], queryFn: () => adminApi.users(), retry: false });
  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
  const suspend = useMutation({
    mutationFn: (id: string) => adminApi.suspendUser(id),
    onSuccess: () => { toast.success(t("suspended")); invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : tc("actionFailed")),
  });
  const reactivate = useMutation({
    mutationFn: (id: string) => adminApi.reactivateUser(id),
    onSuccess: () => { toast.success(t("reactivated")); invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : tc("actionFailed")),
  });

  if (q.isPending) return <TableSkeleton />;
  if (q.isError) return (<><ReadOnlyBanner /><ErrorState message={isForbiddenError(q.error) ? tStates("forbiddenSub") : undefined} onRetry={isForbiddenError(q.error) ? undefined : () => void q.refetch()} /></>);
  if (!q.data?.length) return <><ReadOnlyBanner /><EmptyState title={t("users")} /></>;
  return (
    <div>
      <ReadOnlyBanner />
      <div className="overflow-hidden rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{tc("name")}</TableHead>
              <TableHead>{tc("email")}</TableHead>
              <TableHead>{t("roles")}</TableHead>
              <TableHead>{tc("status")}</TableHead>
              <TableHead>{tc("created")}</TableHead>
              {canManage || canManageRoles ? <TableHead>{tc("actions")}</TableHead> : null}
            </TableRow>
          </TableHeader>
          <TableBody>
            {q.data.map((u) => (
              <TableRow key={u.id}>
                <TableCell className="font-medium">{u.firstName} {u.lastName}</TableCell>
                <TableCell dir="ltr">{u.email}</TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    {(u.platformRoles ?? []).length ? (
                      (u.platformRoles ?? []).map((r) => (
                        <span key={r.key} className="rounded bg-secondary px-1.5 py-0.5 font-mono text-xs" dir="ltr">{r.key}</span>
                      ))
                    ) : (
                      <span className="text-xs text-muted-foreground">{t("noRoles")}</span>
                    )}
                  </div>
                </TableCell>
                <TableCell><StatusBadge status={u.status} /></TableCell>
                <TableCell>{formatDateTime(u.createdAt, intl)}</TableCell>
                {canManage || canManageRoles ? (
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {canManageRoles ? (
                        <Button type="button" variant="outline" size="sm" onClick={() => setSelected(u)} aria-label={`${t("manageRoles")}: ${u.email}`}>
                          <UserCog className="size-4" aria-hidden /> {t("manageRoles")}
                        </Button>
                      ) : null}
                      {canManage ? (
                        u.status === "SUSPENDED" ? (
                          <Button type="button" variant="outline" size="sm" loading={reactivate.isPending} onClick={() => reactivate.mutate(u.id)}><CheckCircle2 className="size-4" aria-hidden /> {t("reactivate")}</Button>
                        ) : (
                          <Button type="button" variant="outline" size="sm" loading={suspend.isPending} onClick={() => suspend.mutate(u.id)}><Ban className="size-4" aria-hidden /> {t("suspend")}</Button>
                        )
                      ) : null}
                    </div>
                  </TableCell>
                ) : null}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {selected && actor ? (
        <UserRolesDialog user={selected} actorId={actor.id} onClose={() => setSelected(null)} />
      ) : null}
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
          <TableHeader><TableRow>{cols.map((c) => <TableHead key={c} className="capitalize" dir="ltr">{c}</TableHead>)}</TableRow></TableHeader>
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

export function AdminOrders() { const t = useTranslations("admin"); return <AdminGenericTable title={t("orders")} queryKey="orders" fetcher={() => adminApi.orders()} />; }
export function AdminPayments() { const t = useTranslations("admin"); return <AdminGenericTable title={t("payments")} queryKey="payments" fetcher={() => adminApi.payments()} />; }
export function AdminRefunds() { const t = useTranslations("admin"); return <AdminGenericTable title={t("refunds")} queryKey="refunds" fetcher={() => adminApi.refunds()} />; }
export function AdminShipments() { const t = useTranslations("admin"); return <AdminGenericTable title={t("shipments")} queryKey="shipments" fetcher={() => adminApi.shipments()} />; }
export function AdminSecurity() { const t = useTranslations("admin"); return <AdminGenericTable title={t("security")} queryKey="security" fetcher={() => adminApi.securityEvents()} />; }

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
          <TableHeader><TableRow><TableHead>{tc("name")}</TableHead><TableHead>{tc("slug")}</TableHead><TableHead>{tc("status")}</TableHead><TableHead>{tc("email")}</TableHead></TableRow></TableHeader>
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
    onError: (e) => toast.error(e instanceof Error ? e.message : tc("actionFailed")),
  });
  const off = useMutation({
    mutationFn: (id: string) => couponsApi.deactivate(id),
    onSuccess: () => { toast.success(t("couponOff")); invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : tc("actionFailed")),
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
              <div className="space-y-2"><Label htmlFor="c-max">{t("maxRedemptions")} <span className="text-muted-foreground">({tc("optional")})</span></Label><Input id="c-max" type="number" min="1" dir="ltr" value={form.maxRedemptions} onChange={(e) => setForm((f) => ({ ...f, maxRedemptions: e.target.value }))} /></div>
              <div className="space-y-2"><Label htmlFor="c-per">{t("perUserLimit")} <span className="text-muted-foreground">({tc("optional")})</span></Label><Input id="c-per" type="number" min="1" dir="ltr" value={form.perUserLimit} onChange={(e) => setForm((f) => ({ ...f, perUserLimit: e.target.value }))} /></div>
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
