"use client";
import * as React from "react";
import { useTranslations, useLocale } from "next-intl";
import { LayoutDashboard, Users, Store, Package, CreditCard, RotateCcw, Truck, LayoutGrid, ShieldAlert, Ticket } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const locale = useLocale();
  const t = useTranslations("admin");
  const links = [
    { href: `/${locale}/admin/dashboard`, label: t("dashboard"), icon: <LayoutDashboard className="size-4" aria-hidden /> },
    { href: `/${locale}/admin/users`, label: t("users"), icon: <Users className="size-4" aria-hidden /> },
    { href: `/${locale}/admin/vendors`, label: t("vendors"), icon: <Store className="size-4" aria-hidden /> },
    { href: `/${locale}/admin/orders`, label: t("orders"), icon: <Package className="size-4" aria-hidden /> },
    { href: `/${locale}/admin/payments`, label: t("payments"), icon: <CreditCard className="size-4" aria-hidden /> },
    { href: `/${locale}/admin/refunds`, label: t("refunds"), icon: <RotateCcw className="size-4" aria-hidden /> },
    { href: `/${locale}/admin/shipments`, label: t("shipments"), icon: <Truck className="size-4" aria-hidden /> },
    { href: `/${locale}/admin/catalog`, label: t("catalog"), icon: <LayoutGrid className="size-4" aria-hidden /> },
    { href: `/${locale}/admin/coupons`, label: t("coupons"), icon: <Ticket className="size-4" aria-hidden /> },
    { href: `/${locale}/admin/security`, label: t("security"), icon: <ShieldAlert className="size-4" aria-hidden /> },
  ];
  return (
    <DashboardShell title={t("title")} links={links}>
      {children}
    </DashboardShell>
  );
}
