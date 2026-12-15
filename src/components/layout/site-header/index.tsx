"use client";
import * as React from "react";
import Link from "next/link";
import { useTranslations, useLocale } from "next-intl";
import { usePathname, useRouter } from "next/navigation";
import { Building2, Menu, X, Search, UserRound, LogOut, ShoppingCart, ChevronDown, Bell } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LocaleSwitcher, ThemeToggle } from "@/components/layout/header-controls";
import { useAuth } from "@/providers/auth-provider";
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator,
} from "@/components/ui/dropdown";
import { notificationsApi } from "@/lib/api/social";
import { useQuery } from "@tanstack/react-query";

export function SiteHeader() {
  const t = useTranslations("nav");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAuthenticated, logout } = useAuth();
  const [open, setOpen] = React.useState(false);
  const [q, setQ] = React.useState("");

  const unread = useQuery({
    queryKey: ["notifications", "unread-count"],
    queryFn: async () => {
      const items = await notificationsApi.list();
      return items.filter((n) => !n.readAt).length;
    },
    enabled: isAuthenticated,
    staleTime: 30_000,
  });

  const links = [
    { href: `/${locale}`, label: t("home") },
    { href: `/${locale}/products`, label: t("products") },
    { href: `/${locale}/categories`, label: t("categories") },
    { href: `/${locale}/services`, label: t("services") },
    { href: `/${locale}/about`, label: t("about") },
    { href: `/${locale}/contact`, label: t("contact") },
  ];

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(`/${locale}/search?q=${encodeURIComponent(q)}`);
    setOpen(false);
  };

  const onLogout = async () => {
    await logout();
    toast.success(t("profile") ? "Logged out." : "");
    router.push(`/${locale}/login`);
  };

  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
        <Link href={`/${locale}`} className="flex shrink-0 items-center gap-2 font-bold text-lg tracking-tight" aria-label="Buildora">
          <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Building2 className="size-5" aria-hidden />
          </span>
          <span>Buildora</span>
        </Link>

        <nav aria-label="Primary" className="ms-4 hidden items-center gap-1 lg:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={pathname === l.href ? "page" : undefined}
              className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <form onSubmit={submitSearch} className="ms-auto hidden w-full max-w-xs items-center md:flex" role="search">
          <label htmlFor="header-search" className="sr-only">{t("search")}</label>
          <div className="relative w-full">
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input id="header-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")} className="ps-9 h-9" />
          </div>
        </form>

        <div className="ms-auto flex items-center gap-1 md:ms-0">
          <LocaleSwitcher />
          <ThemeToggle />
          {isAuthenticated ? (
            <>
              <Button asChild variant="ghost" size="icon" className="relative" aria-label={t("cart")}>
                <Link href={`/${locale}/cart`}>
                  <ShoppingCart className="size-5" aria-hidden />
                </Link>
              </Button>
              <Button asChild variant="ghost" size="icon" className="relative" aria-label={t("notifications")}>
                <Link href={`/${locale}/notifications`}>
                  <Bell className="size-5" aria-hidden />
                  {(unread.data ?? 0) > 0 ? (
                    <span className="absolute -end-0.5 -top-0.5 flex size-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                      {unread.data}
                    </span>
                  ) : null}
                </Link>
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="gap-1">
                    <UserRound className="size-4" aria-hidden />
                    <span className="hidden max-w-28 truncate sm:inline">{user ? `${user.firstName} ${user.lastName}` : t("account")}</span>
                    <ChevronDown className="size-3 opacity-60" aria-hidden />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>{user ? `${user.email}` : ""}</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => router.push(`/${locale}/account`)}>{t("profile")}</DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => router.push(`/${locale}/orders`)}>{t("orders")}</DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => router.push(`/${locale}/messages`)}>{t("messages")}</DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => router.push(`/${locale}/vendor/create`)}>{t("becomeVendor")}</DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => router.push(`/${locale}/admin/dashboard`)}>{t("admin")}</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => void onLogout()}>
                    <LogOut className="me-2 size-4" aria-hidden />{t("logout")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Button asChild variant="ghost" size="sm">
                <Link href={`/${locale}/login`}>{t("login")}</Link>
              </Button>
              <Button asChild size="sm">
                <Link href={`/${locale}/register`}>{t("register")}</Link>
              </Button>
            </div>
          )}
          <Button variant="ghost" size="icon" className="lg:hidden" aria-expanded={open} aria-label={t("menu")} onClick={() => setOpen((v) => !v)}>
            {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
          </Button>
        </div>
      </div>

      {open ? (
        <div className="border-t px-4 py-4 lg:hidden">
          <form onSubmit={submitSearch} className="mb-3 md:hidden" role="search">
            <label htmlFor="mobile-search" className="sr-only">{t("search")}</label>
            <Input id="mobile-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")} />
          </form>
          <nav aria-label="Mobile" className="grid gap-1">
            {links.map((l) => (
              <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="rounded-md px-3 py-2.5 text-sm font-medium hover:bg-accent">
                {l.label}
              </Link>
            ))}
            {isAuthenticated ? (
              <>
                <Link href={`/${locale}/account`} onClick={() => setOpen(false)} className="rounded-md px-3 py-2.5 text-sm hover:bg-accent">{t("account")}</Link>
                <Link href={`/${locale}/cart`} onClick={() => setOpen(false)} className="rounded-md px-3 py-2.5 text-sm hover:bg-accent">{t("cart")}</Link>
                <Link href={`/${locale}/orders`} onClick={() => setOpen(false)} className="rounded-md px-3 py-2.5 text-sm hover:bg-accent">{t("orders")}</Link>
                <Link href={`/${locale}/messages`} onClick={() => setOpen(false)} className="rounded-md px-3 py-2.5 text-sm hover:bg-accent">{t("messages")}</Link>
                <button type="button" onClick={() => void onLogout()} className="rounded-md px-3 py-2.5 text-start text-sm hover:bg-accent cursor-pointer">{t("logout")}</button>
              </>
            ) : (
              <div className="mt-2 flex gap-2">
                <Button asChild variant="outline" className="flex-1"><Link href={`/${locale}/login`}>{t("login")}</Link></Button>
                <Button asChild className="flex-1"><Link href={`/${locale}/register`}>{t("register")}</Link></Button>
              </div>
            )}
          </nav>
        </div>
      ) : null}
    </header>
  );
}
