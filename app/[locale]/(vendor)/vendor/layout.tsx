"use client";
import * as React from "react";
import { useTranslations, useLocale } from "next-intl";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { LayoutDashboard, ListOrdered, Warehouse, Users, Settings, Package, Store, ArrowRight, Plus } from "lucide-react";
import { DashboardShell, type ShellLink } from "@/components/layout/dashboard-shell";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card-badge";
import { StatusBadge, ListSkeleton, ErrorState, EmptyState } from "@/components/shared/states";
import { vendorsApi } from "@/lib/api/commerce";
import { useAuth } from "@/providers/auth-provider";

export default function VendorLayout({ children }: { children: React.ReactNode }) {
  const locale = useLocale();
  const pathname = usePathname();
  const segment = pathname.split("/").filter(Boolean)[2];
  const vendorId = segment && segment !== "create" ? segment : "";
  const isCreatePage = segment === "create";
  const t = useTranslations("vendor");
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [manualId, setManualId] = React.useState("");

  const mine = useQuery({
    queryKey: ["vendors", "mine"],
    queryFn: () => vendorsApi.mine(),
    enabled: isAuthenticated && !vendorId && !isCreatePage,
    retry: false,
  });

  // Single vendor account: jump straight to its dashboard.
  React.useEffect(() => {
    if (vendorId || isCreatePage) return;
    if (mine.data?.length === 1) {
      router.replace(`/${locale}/vendor/${mine.data[0].id}/dashboard`);
    }
  }, [mine.data, vendorId, isCreatePage, locale, router]);

  const links: ShellLink[] = vendorId
    ? [
        { href: `/${locale}/vendor/${vendorId}/dashboard`, label: t("title"), icon: <LayoutDashboard className="size-4" aria-hidden /> },
        { href: `/${locale}/vendor/${vendorId}/listings`, label: t("listings"), icon: <ListOrdered className="size-4" aria-hidden /> },
        { href: `/${locale}/vendor/${vendorId}/inventory`, label: t("inventory"), icon: <Warehouse className="size-4" aria-hidden /> },
        { href: `/${locale}/vendor/${vendorId}/orders`, label: t("orders"), icon: <Package className="size-4" aria-hidden /> },
        { href: `/${locale}/vendor/${vendorId}/team`, label: t("team"), icon: <Users className="size-4" aria-hidden /> },
        { href: `/${locale}/vendor/${vendorId}/settings`, label: t("settings"), icon: <Settings className="size-4" aria-hidden /> },
      ]
    : [];

  if (isCreatePage) {
    return <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">{children}</div>;
  }

  if (!vendorId) {
    const vendors = mine.data ?? [];
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <h1 className="mb-2 text-2xl font-bold sm:text-3xl">{t("title")}</h1>
        <p className="mb-6 text-sm text-muted-foreground">{t("createSub")}</p>

        {authLoading || (isAuthenticated && mine.isPending) ? (
          <ListSkeleton rows={2} />
        ) : !isAuthenticated ? (
          <EmptyState
            title={t("noVendorTitle")}
            sub={t("noVendorSub")}
            action={
              <Button asChild>
                <Link href={`/${locale}/login?next=${encodeURIComponent(`/${locale}/vendor`)}`}>{t("openDashboard")} <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden /></Link>
              </Button>
            }
          />
        ) : mine.isError ? (
          <ErrorState message={t("mineError")} onRetry={() => void mine.refetch()} />
        ) : vendors.length === 0 ? (
          <EmptyState
            title={t("noVendorTitle")}
            sub={t("noVendorSub")}
            action={
              <Button asChild>
                <Link href={`/${locale}/vendor/create`}><Plus className="size-4" aria-hidden /> {t("create")}</Link>
              </Button>
            }
          />
        ) : (
          <div className="space-y-4">
            {vendors.map((v) => (
              <Card key={v.id} className="flex flex-wrap items-center gap-4 p-5">
                <span className="flex size-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Store className="size-5" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-semibold">
                    {v.name} <StatusBadge status={v.status} />
                  </p>
                  {v.description ? <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{v.description}</p> : null}
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t("yourRole")}: {v.roles.map((r) => r.name).join(", ") || "—"}
                  </p>
                </div>
                <Button asChild>
                  <Link href={`/${locale}/vendor/${v.id}/dashboard`}>{t("openDashboard")} <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden /></Link>
                </Button>
              </Card>
            ))}
          </div>
        )}

        {isAuthenticated ? (
          <details className="mt-8 rounded-xl border bg-card p-4 text-sm">
            <summary className="cursor-pointer font-medium">{t("manualEntry")}</summary>
            <form
              onSubmit={(e) => { e.preventDefault(); if (manualId.trim()) router.push(`/${locale}/vendor/${manualId.trim()}/dashboard`); }}
              className="mt-3 flex flex-col gap-2 sm:flex-row"
            >
              <label htmlFor="manual-vendor" className="sr-only">{t("vendorId")}</label>
              <Input id="manual-vendor" dir="ltr" value={manualId} onChange={(e) => setManualId(e.target.value)} placeholder={t("vendorIdPlaceholder")} />
              <Button type="submit" variant="outline" className="shrink-0">{t("openDashboard")}</Button>
            </form>
          </details>
        ) : null}
      </div>
    );
  }

  return (
    <DashboardShell title={t("title")} links={links}>
      {children}
    </DashboardShell>
  );
}
