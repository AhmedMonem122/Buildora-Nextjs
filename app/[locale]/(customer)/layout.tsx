"use client";
import * as React from "react";
import { useTranslations, useLocale } from "next-intl";
import { UserRound, ShoppingCart, Package, CreditCard, MessageSquare, Bell, FileText, Store } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  const t = useTranslations("nav");
  const ta = useTranslations("account");
  const tCheckout = useTranslations("checkout");
  const locale = useLocale();
  const links = [
    { href: `/${locale}/account`, label: ta("title"), icon: <UserRound className="size-4" aria-hidden /> },
    { href: `/${locale}/orders`, label: t("orders"), icon: <Package className="size-4" aria-hidden /> },
    { href: `/${locale}/cart`, label: t("cart"), icon: <ShoppingCart className="size-4" aria-hidden /> },
    { href: `/${locale}/checkout`, label: tCheckout("title"), icon: <CreditCard className="size-4" aria-hidden /> },
    { href: `/${locale}/messages`, label: t("messages"), icon: <MessageSquare className="size-4" aria-hidden /> },
    { href: `/${locale}/notifications`, label: t("notifications"), icon: <Bell className="size-4" aria-hidden /> },
    { href: `/${locale}/rfq`, label: t("rfq"), icon: <FileText className="size-4" aria-hidden /> },
    { href: `/${locale}/vendor/create`, label: t("becomeVendor"), icon: <Store className="size-4" aria-hidden /> },
  ];
  return (
    <DashboardShell title={ta("title")} links={links}>
      {children}
    </DashboardShell>
  );
}
