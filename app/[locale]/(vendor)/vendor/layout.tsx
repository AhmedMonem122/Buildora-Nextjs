"use client";
import * as React from "react";
import { useTranslations, useLocale } from "next-intl";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, ListOrdered, Warehouse, Users, Settings, Package } from "lucide-react";
import { DashboardShell, type ShellLink } from "@/components/layout/dashboard-shell";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function VendorLayout({ children }: { children: React.ReactNode }) {
  const locale = useLocale();
  const pathname = usePathname();
  const segment = pathname.split("/").filter(Boolean)[2];
  const vendorId = segment && segment !== "create" ? segment : "";
  const t = useTranslations("vendor");
  const router = useRouter();
  const [manualId, setManualId] = React.useState("");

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

  if (!vendorId) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <h1 className="mb-2 text-2xl font-bold">{t("title")}</h1>
        <p className="mb-4 text-sm text-muted-foreground">{t("vendorId")}</p>
        <form
          onSubmit={(e) => { e.preventDefault(); if (manualId.trim()) router.push(`/${locale}/vendor/${manualId.trim()}/dashboard`); }}
          className="flex flex-col gap-2 sm:flex-row"
        >
          <label htmlFor="manual-vendor" className="sr-only">{t("vendorId")}</label>
          <Input id="manual-vendor" dir="ltr" value={manualId} onChange={(e) => setManualId(e.target.value)} placeholder={t("vendorIdPlaceholder")} />
          <Button type="submit" className="shrink-0">{t("openDashboard")}</Button>
        </form>
        <div className="mt-4">{children}</div>
      </div>
    );
  }

  return (
    <DashboardShell title={t("title")} links={links}>
      {children}
    </DashboardShell>
  );
}
