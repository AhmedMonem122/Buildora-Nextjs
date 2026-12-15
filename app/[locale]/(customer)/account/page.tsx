"use client";
import { useTranslations, useLocale } from "next-intl";
import { UserRound, ShoppingCart, Package, CreditCard, MessageSquare, Bell, FileText, Star } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { AccountClient } from "@/components/features/account/account-client";

export default function AccountPage() {
  const t = useTranslations("nav");
  const ta = useTranslations("account");
  const locale = useLocale();
  const links = [
    { href: `/${locale}/account`, label: ta("title"), icon: <UserRound className="size-4" aria-hidden /> },
    { href: `/${locale}/orders`, label: t("orders"), icon: <Package className="size-4" aria-hidden /> },
    { href: `/${locale}/cart`, label: t("cart"), icon: <ShoppingCart className="size-4" aria-hidden /> },
    { href: `/${locale}/checkout`, label: useTranslations("checkout")("title"), icon: <CreditCard className="size-4" aria-hidden /> },
    { href: `/${locale}/messages`, label: t("messages"), icon: <MessageSquare className="size-4" aria-hidden /> },
    { href: `/${locale}/notifications`, label: t("notifications"), icon: <Bell className="size-4" aria-hidden /> },
    { href: `/${locale}/rfq`, label: t("rfq"), icon: <FileText className="size-4" aria-hidden /> },
    { href: `/${locale}/products`, label: t("products"), icon: <Star className="size-4" aria-hidden /> },
  ];
  return (
    <DashboardShell title={ta("title")} links={links}>
      <AccountClient />
    </DashboardShell>
  );
}
