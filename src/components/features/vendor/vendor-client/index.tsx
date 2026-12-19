"use client";
import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations, useLocale } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { PackagePlus, Truck, Warehouse, ListOrdered, Users, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { PhoneInput } from "@/components/ui/phone-input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { vendorsApi } from "@/lib/api/commerce";
import { EmptyState, ErrorState, StatusBadge, TableSkeleton, FormSkeleton } from "@/components/shared/states";
import { formatMoney, intlLocale, truncateId } from "@/lib/utils";
import { catalogApi } from "@/lib/api/catalog";

export function CreateVendorForm() {
  const t = useTranslations("vendor");
  const tc = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();
  const [form, setForm] = React.useState({ name: "", description: "", contactEmail: "", phone: "" });
  const create = useMutation({
    mutationFn: () => vendorsApi.create(form),
    onSuccess: (v) => { toast.success(t("created")); router.push(`/${locale}/vendor/${v.id}/dashboard`); },
    onError: (e) => toast.error(e instanceof Error ? e.message : tc("actionFailed")),
  });
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));
  return (
    <Card className="mx-auto max-w-2xl">
      <CardHeader>
        <CardTitle>{t("createTitle")}</CardTitle>
        <CardDescription>{t("createSub")}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={(e) => { e.preventDefault(); create.mutate(); }} className="space-y-4">
          <div className="space-y-2"><Label htmlFor="v-name">{tc("name")} *</Label><Input id="v-name" required value={form.name} onChange={set("name")} /></div>
          <div className="space-y-2"><Label htmlFor="v-desc">{tc("description")}</Label><Input id="v-desc" value={form.description} onChange={set("description")} /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><Label htmlFor="v-email">{t("contactEmail")}</Label><Input id="v-email" type="email" dir="ltr" value={form.contactEmail} onChange={set("contactEmail")} /></div>
            <div className="space-y-2"><Label htmlFor="v-phone">{t("phone")}</Label><PhoneInput id="v-phone" value={form.phone} onChange={(v) => setForm((f) => ({ ...f, phone: v }))} /></div>
          </div>
          <Button type="submit" size="lg" loading={create.isPending} disabled={create.isPending || !form.name.trim()}>
            <PackagePlus className="size-4" aria-hidden /> {create.isPending ? tc("loading") : t("create")}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

export function VendorDashboard({ vendorId }: { vendorId: string }) {
  const t = useTranslations("vendor");
  const tc = useTranslations("common");
  const tcatalog = useTranslations("catalog");
  const locale = useLocale();
  const intl = intlLocale(locale);
  const listings = useQuery({ queryKey: ["vendor-listings", vendorId], queryFn: () => vendorsApi.listListings(vendorId) });
  const rates = useQuery({ queryKey: ["shipping-rates", vendorId], queryFn: () => vendorsApi.shippingRates(vendorId) });
  const active = (listings.data ?? []).filter((l) => l.status === "ACTIVE").length;

  const cards = [
    { icon: ListOrdered, label: t("listings"), value: listings.data?.length ?? "—", href: `/${locale}/vendor/${vendorId}/listings` },
    { icon: Warehouse, label: t("inventory"), value: "—", href: `/${locale}/vendor/${vendorId}/inventory` },
    { icon: Truck, label: t("shippingRates"), value: rates.data?.length ?? "—", href: `/${locale}/vendor/${vendorId}/settings` },
    { icon: Users, label: t("team"), value: "•", href: `/${locale}/vendor/${vendorId}/team` },
  ];
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <Link key={c.label} href={c.href} className="rounded-xl border bg-card p-5 transition-shadow hover:shadow-md">
            <c.icon className="mb-3 size-6 text-primary" aria-hidden />
            <p className="text-sm text-muted-foreground">{c.label}</p>
            <p className="text-2xl font-bold">{listings.isPending ? "…" : c.value}</p>
          </Link>
        ))}
      </div>
      <Card>
        <CardHeader><CardTitle>{t("listings")}</CardTitle><CardDescription>{t("activeCount", { count: active })}</CardDescription></CardHeader>
        <CardContent>
          {listings.isPending ? <TableSkeleton rows={3} /> : listings.isError ? <ErrorState onRetry={() => void listings.refetch()} /> : !listings.data?.length ? (
            <EmptyState title={t("listings")} action={<Button asChild><Link href={`/${locale}/vendor/${vendorId}/listings`}><Plus className="size-4" aria-hidden /> {t("newListing")}</Link></Button>} />
          ) : (
            <Table>
              <TableHeader><TableRow><TableHead>{tcatalog("variant")}</TableHead><TableHead>{tc("price")}</TableHead><TableHead>{tc("status")}</TableHead></TableRow></TableHeader>
              <TableBody>
                {listings.data.map((l) => (
                  <TableRow key={l.id}>
                    <TableCell className="font-mono text-xs" dir="ltr">{truncateId(l.variantId)}</TableCell>
                    <TableCell>{formatMoney(l.price, l.currency, intl)}</TableCell>
                    <TableCell><StatusBadge status={l.status} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      <p className="text-xs text-muted-foreground">{t("productsNote")}</p>
    </div>
  );
}

export function VendorListings({ vendorId }: { vendorId: string }) {
  const t = useTranslations("vendor");
  const tc = useTranslations("common");
  const locale = useLocale();
  const intl = intlLocale(locale);
  const queryClient = useQueryClient();
  const listings = useQuery({ queryKey: ["vendor-listings", vendorId], queryFn: () => vendorsApi.listListings(vendorId) });
  const [variantId, setVariantId] = React.useState("");
  const [price, setPrice] = React.useState("");
  const [currency, setCurrency] = React.useState("USD");
  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ["vendor-listings", vendorId] });
  const create = useMutation({
    mutationFn: () => vendorsApi.createListing(vendorId, { variantId, price: Number(price), currency: currency.toUpperCase() }),
    onSuccess: () => { toast.success(t("listingCreated")); setVariantId(""); setPrice(""); invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : tc("actionFailed")),
  });
  const setStatus = useMutation({
    mutationFn: (v: { id: string; status: "ACTIVE" | "INACTIVE" }) => vendorsApi.setListingStatus(vendorId, v.id, v.status),
    onSuccess: () => { toast.success(t("listingUpdated")); invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : tc("actionFailed")),
  });
  const del = useMutation({
    mutationFn: (id: string) => vendorsApi.deleteListing(vendorId, id),
    onSuccess: () => { toast.success(t("listingDeleted")); invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : tc("actionFailed")),
  });

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader><CardTitle>{t("newListing")}</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={(e) => { e.preventDefault(); create.mutate(); }} className="grid gap-4 sm:grid-cols-4">
            <div className="space-y-2 sm:col-span-2"><Label htmlFor="variantId">{t("variantId")} *</Label><Input id="variantId" dir="ltr" required value={variantId} onChange={(e) => setVariantId(e.target.value)} placeholder={t("variantId")} /></div>
            <div className="space-y-2"><Label htmlFor="price">{tc("price")} *</Label><Input id="price" type="number" min="0" step="0.01" dir="ltr" required value={price} onChange={(e) => setPrice(e.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="currency">{tc("currency")}</Label><Input id="currency" dir="ltr" maxLength={3} value={currency} onChange={(e) => setCurrency(e.target.value)} /></div>
            <div><Button type="submit" loading={create.isPending} disabled={create.isPending || !variantId.trim()}><Plus className="size-4" aria-hidden /> {t("newListing")}</Button></div>
          </form>
        </CardContent>
      </Card>
      {listings.isPending ? <TableSkeleton /> : listings.isError ? <ErrorState onRetry={() => void listings.refetch()} /> : !listings.data?.length ? (
        <EmptyState title={t("listings")} />
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card">
          <Table>
            <TableHeader><TableRow><TableHead>{t("variantId")}</TableHead><TableHead>{tc("price")}</TableHead><TableHead>{tc("status")}</TableHead><TableHead>{tc("actions")}</TableHead></TableRow></TableHeader>
            <TableBody>
              {listings.data.map((l) => (
                <TableRow key={l.id}>
                  <TableCell className="font-mono text-xs" dir="ltr">{truncateId(l.variantId)}</TableCell>
                  <TableCell>{formatMoney(l.price, l.currency, intl)}</TableCell>
                  <TableCell><StatusBadge status={l.status} /></TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button asChild variant="outline" size="sm"><Link href={`/${locale}/vendor/${vendorId}/inventory?listing=${l.id}`}>{t("inventory")}</Link></Button>
                      <Button type="button" variant="outline" size="sm" loading={setStatus.isPending} onClick={() => setStatus.mutate({ id: l.id, status: l.status === "ACTIVE" ? "INACTIVE" : "ACTIVE" })}>
                        {l.status === "ACTIVE" ? t("deactivate") : t("activate")}
                      </Button>
                      <Button type="button" variant="ghost" size="icon" aria-label={tc("delete")} loading={del.isPending} onClick={() => del.mutate(l.id)}><Trash2 className="size-4 text-destructive" aria-hidden /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}

export function VendorInventory({ vendorId }: { vendorId: string }) {
  const t = useTranslations("vendor");
  const tc = useTranslations("common");
  const queryClient = useQueryClient();
  const listings = useQuery({ queryKey: ["vendor-listings", vendorId], queryFn: () => vendorsApi.listListings(vendorId) });
  const [quantities, setQuantities] = React.useState<Record<string, string>>({});
  const [deltas, setDeltas] = React.useState<Record<string, string>>({});
  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ["vendor-listings", vendorId] });
  const setInv = useMutation({
    mutationFn: (v: { listingId: string; quantity: number }) => vendorsApi.setInventory(vendorId, v.listingId, v.quantity),
    onSuccess: () => { toast.success(t("inventorySaved")); invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : tc("actionFailed")),
  });
  const adjust = useMutation({
    mutationFn: (v: { listingId: string; delta: number }) => vendorsApi.adjustInventory(vendorId, v.listingId, v.delta),
    onSuccess: () => { toast.success(t("inventorySaved")); invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : tc("actionFailed")),
  });

  if (listings.isPending) return <TableSkeleton />;
  if (listings.isError) return <ErrorState onRetry={() => void listings.refetch()} />;
  if (!listings.data?.length) return <EmptyState title={t("inventory")} />;

  return (
    <div className="space-y-3">
      {listings.data.map((l) => (
        <Card key={l.id}>
          <CardContent className="flex flex-wrap items-end gap-3 pt-5">
            <div className="min-w-40 flex-1">
              <p className="font-mono text-xs" dir="ltr">{truncateId(l.id)}</p>
              <p className="text-xs text-muted-foreground">{l.inventory ? `${l.inventory.quantity} (- ${l.inventory.reserved ?? 0})` : "—"}</p>
            </div>
            <div className="space-y-1">
              <Label htmlFor={`set-${l.id}`}>{t("setInventory")}</Label>
              <Input id={`set-${l.id}`} type="number" min="0" dir="ltr" className="w-28" value={quantities[l.id] ?? ""} onChange={(e) => setQuantities((s) => ({ ...s, [l.id]: e.target.value }))} />
            </div>
            <Button type="button" variant="outline" loading={setInv.isPending} disabled={!quantities[l.id]} onClick={() => setInv.mutate({ listingId: l.id, quantity: Number(quantities[l.id]) })}>{tc("save")}</Button>
            <div className="space-y-1">
              <Label htmlFor={`adj-${l.id}`}>{t("adjust")}</Label>
              <Input id={`adj-${l.id}`} type="number" dir="ltr" className="w-28" value={deltas[l.id] ?? ""} onChange={(e) => setDeltas((s) => ({ ...s, [l.id]: e.target.value }))} />
            </div>
            <Button type="button" variant="secondary" loading={adjust.isPending} disabled={!deltas[l.id]} onClick={() => adjust.mutate({ listingId: l.id, delta: Number(deltas[l.id]) })}>{t("adjust")}</Button>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export function VendorSettings({ vendorId }: { vendorId: string }) {
  const t = useTranslations("vendor");
  const tc = useTranslations("common");
  const queryClient = useQueryClient();
  const rates = useQuery({ queryKey: ["shipping-rates", vendorId], queryFn: () => vendorsApi.shippingRates(vendorId) });
  const [currency, setCurrency] = React.useState("USD");
  const [fee, setFee] = React.useState("");
  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ["shipping-rates", vendorId] });
  const save = useMutation({
    mutationFn: () => vendorsApi.upsertShippingRate(vendorId, currency.toUpperCase(), Number(fee)),
    onSuccess: () => { toast.success(t("rateSaved")); invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : tc("actionFailed")),
  });
  const del = useMutation({
    mutationFn: (cur: string) => vendorsApi.deleteShippingRate(vendorId, cur),
    onSuccess: () => { toast.success(t("rateDeleted")); invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : tc("actionFailed")),
  });

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader><CardTitle>{t("shippingRates")}</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="flex flex-wrap items-end gap-3">
            <div className="space-y-2"><Label htmlFor="rate-cur">{tc("currency")}</Label><Input id="rate-cur" dir="ltr" maxLength={3} value={currency} onChange={(e) => setCurrency(e.target.value)} className="w-24" /></div>
            <div className="space-y-2"><Label htmlFor="rate-fee">{t("fee")} *</Label><Input id="rate-fee" type="number" min="0" step="0.01" dir="ltr" required value={fee} onChange={(e) => setFee(e.target.value)} className="w-36" /></div>
            <Button type="submit" loading={save.isPending} disabled={save.isPending || !fee}><Truck className="size-4" aria-hidden /> {t("saveRate")}</Button>
          </form>
          <div className="mt-5">
            {rates.isPending ? <FormSkeleton /> : rates.isError ? <ErrorState onRetry={() => void rates.refetch()} /> : !rates.data?.length ? (
              <p className="text-sm text-muted-foreground">{t("shippingRates")}: —</p>
            ) : (
              <ul className="space-y-2">
                {rates.data.map((r) => (
                  <li key={r.currency} className="flex items-center gap-3 rounded-lg border px-3 py-2 text-sm">
                    <span className="font-semibold" dir="ltr">{r.currency}</span><span>{r.fee}</span>
                    <Button type="button" variant="ghost" size="sm" className="ms-auto" loading={del.isPending} onClick={() => del.mutate(r.currency)}><Trash2 className="size-4 text-destructive" aria-hidden /> {tc("delete")}</Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </CardContent>
      </Card>

      <VendorCatalogForms />
    </div>
  );
}

/** Platform catalog forms (require platform.catalog.manage on the backend; errors are surfaced honestly). */
export function VendorCatalogForms() {
  const t = useTranslations("admin");
  const tc = useTranslations("common");
  const queryClient = useQueryClient();
  const categories = useQuery({ queryKey: ["categories", "admin"], queryFn: () => catalogApi.adminCategories("list"), retry: false });
  const products = useQuery({ queryKey: ["products", "admin-list"], queryFn: () => catalogApi.listProducts(), retry: false });
  const [catName, setCatName] = React.useState("");
  const [prodName, setProdName] = React.useState("");
  const [primaryCategoryId, setPrimaryCategoryId] = React.useState("");
  const [variantProductId, setVariantProductId] = React.useState("");
  const [valuesJson, setValuesJson] = React.useState("[]");
  const [isDefault, setIsDefault] = React.useState(true);

  const invalidate = () => { void queryClient.invalidateQueries({ queryKey: ["categories"] }); void queryClient.invalidateQueries({ queryKey: ["products"] }); };
  const createCategory = useMutation({
    mutationFn: () => catalogApi.createCategory({ name: catName }),
    onSuccess: () => { toast.success(t("categorySaved")); setCatName(""); invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : tc("actionFailed")),
  });
  const createProduct = useMutation({
    mutationFn: () => catalogApi.createProduct({ name: prodName, primaryCategoryId }),
    onSuccess: () => { toast.success(t("productSaved")); setProdName(""); invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : tc("actionFailed")),
  });
  const createVariant = useMutation({
    mutationFn: () => {
      let values: unknown[] = [];
      try { values = JSON.parse(valuesJson) as unknown[]; } catch { throw new Error(tc("invalidJson")); }
      return catalogApi.createVariant(variantProductId, { isDefault, values });
    },
    onSuccess: () => { toast.success(t("variantSaved")); invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : tc("actionFailed")),
  });
  const publish = useMutation({
    mutationFn: (id: string) => catalogApi.publishProduct(id),
    onSuccess: () => { toast.success(t("saved")); invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : tc("actionFailed")),
  });
  const archive = useMutation({
    mutationFn: (id: string) => catalogApi.archiveProduct(id),
    onSuccess: () => { toast.success(t("saved")); invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : tc("actionFailed")),
  });

  const flat: { id: string; name: string }[] = [];
  const walk = (nodes: { id: string; name: string; children?: { id: string; name: string; children?: never[] }[] }[]) => nodes.forEach((n) => { flat.push(n); if (n.children) walk(n.children as never); });
  if (categories.data) walk(categories.data as never);

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader><CardTitle>{t("newCategory")}</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={(e) => { e.preventDefault(); createCategory.mutate(); }} className="flex gap-2">
            <Input value={catName} onChange={(e) => setCatName(e.target.value)} placeholder={tc("name")} aria-label={t("newCategory")} required />
            <Button type="submit" loading={createCategory.isPending} disabled={createCategory.isPending || !catName.trim()}>{t("newCategory")}</Button>
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>{t("newProduct")}</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={(e) => { e.preventDefault(); createProduct.mutate(); }} className="space-y-3">
            <Input value={prodName} onChange={(e) => setProdName(e.target.value)} placeholder={tc("name")} aria-label={t("newProduct")} required />
            <select value={primaryCategoryId} onChange={(e) => setPrimaryCategoryId(e.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" aria-label={t("primaryCategory")} required>
              <option value="">{t("primaryCategory")}</option>
              {flat.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <Input value={primaryCategoryId} onChange={(e) => setPrimaryCategoryId(e.target.value)} placeholder={t("catalogUuid")} dir="ltr" aria-label={t("categoryUuid")} className="font-mono text-xs" />
            <Button type="submit" loading={createProduct.isPending} disabled={createProduct.isPending || !prodName.trim() || !primaryCategoryId.trim()}>{t("newProduct")}</Button>
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>{t("newVariant")}</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-3">
            <select value={variantProductId} onChange={(e) => setVariantProductId(e.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" aria-label={t("newVariant")}>
              <option value="">{t("productSelect")}</option>
              {(products.data ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <Input value={variantProductId} onChange={(e) => setVariantProductId(e.target.value)} placeholder={t("productPasteUuid")} dir="ltr" aria-label={t("productUuid")} className="font-mono text-xs" />
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} className="size-4 accent-primary" /> {t("isDefault")}</label>
            <div className="space-y-2"><Label htmlFor="values-json">{t("valuesJson")}</Label><Input id="values-json" dir="ltr" value={valuesJson} onChange={(e) => setValuesJson(e.target.value)} className="font-mono text-xs" /></div>
            <Button type="button" loading={createVariant.isPending} disabled={createVariant.isPending || !variantProductId.trim()} onClick={() => createVariant.mutate()}>{t("newVariant")}</Button>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>{t("catalog")}</CardTitle></CardHeader>
        <CardContent>
          {products.isPending ? <FormSkeleton /> : !products.data?.length ? <p className="text-sm text-muted-foreground">—</p> : (
            <ul className="space-y-2">
              {products.data.slice(0, 10).map((p) => (
                <li key={p.id} className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="min-w-0 flex-1 truncate">{p.name}</span>
                  <StatusBadge status={p.status} />
                  {p.status === "DRAFT" ? <Button type="button" size="sm" variant="outline" loading={publish.isPending} onClick={() => publish.mutate(p.id)}>{t("publish")}</Button> : null}
                  {p.status === "PUBLISHED" ? <Button type="button" size="sm" variant="outline" loading={archive.isPending} onClick={() => archive.mutate(p.id)}>{t("archive")}</Button> : null}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
