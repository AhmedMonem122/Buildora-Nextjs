"use client";
import * as React from "react";
import Link from "next/link";
import { useTranslations, useLocale } from "next-intl";
import { usePathname, useRouter } from "next/navigation";
import { Building2, Menu, X, Search, LogOut, ShoppingCart, ChevronDown, Bell } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LocaleSwitcher, ThemeToggle } from "@/components/layout/header-controls";
import { UserAvatar } from "@/components/shared/user-avatar";
import { useAuth } from "@/providers/auth-provider";
import { usePermission } from "@/hooks/use-permission";
import { PLATFORM_ADMIN_VIEW } from "@/types/domain";
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator,
} from "@/components/ui/dropdown";
import { notificationsApi } from "@/lib/api/social";
import { subscribeBroadcast } from "@/lib/realtime";
import { useQuery } from "@tanstack/react-query";
import { isRouteActive } from "@/lib/routing/active-route";
import { cn } from "@/lib/utils";

export function SiteHeader() {
  const t = useTranslations("nav");
  const tauth = useTranslations("auth");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAuthenticated, logout } = useAuth();
  const canViewAdmin = usePermission(PLATFORM_ADMIN_VIEW);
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

  React.useEffect(() => {
    if (!isAuthenticated || !user?.id) return;
    return subscribeBroadcast(`user:${user.id}`, "notification.created", () => {
      void unread.refetch();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, user?.id]);

  // Close the mobile menu on any route change (link click, back button, redirect).
  const [menuPath, setMenuPath] = React.useState(pathname);
  if (menuPath !== pathname) {
    setMenuPath(pathname);
    setOpen(false);
  }

  // Authenticated users get task links only; marketing links stay on public pages.
  const publicLinks = [
    { href: `/${locale}`, label: t("home") },
    { href: `/${locale}/products`, label: t("products") },
    { href: `/${locale}/categories`, label: t("categories") },
    { href: `/${locale}/vendors`, label: t("vendors") },
    { href: `/${locale}/about`, label: t("about") },
    { href: `/${locale}/contact`, label: t("contact") },
  ];
  const accountLinks = [
    { href: `/${locale}/products`, label: t("products") },
    { href: `/${locale}/categories`, label: t("categories") },
    { href: `/${locale}/vendors`, label: t("vendors") },
    { href: `/${locale}/orders`, label: t("orders") },
    { href: `/${locale}/messages`, label: t("messages") },
  ];
  const links = isAuthenticated ? accountLinks : publicLinks;

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(`/${locale}/search?q=${encodeURIComponent(q)}`);
    setOpen(false);
  };

  const onLogout = async () => {
    await logout();
    setOpen(false);
    toast.success(tauth("logoutSuccess"));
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
          {links.map((l) => {
            const active = isRouteActive(pathname, l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                data-active={active || undefined}
                className={cn(
                  "rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                  active && "bg-accent font-semibold text-foreground shadow-sm",
                )}
              >
                {l.label}
              </Link>
            );
          })}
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
              <Button asChild variant="ghost" size="icon" className={cn("relative hidden sm:inline-flex", isRouteActive(pathname, `/${locale}/cart`) && "bg-accent text-foreground")} aria-label={t("cart")} aria-current={isRouteActive(pathname, `/${locale}/cart`) ? "page" : undefined}>
                <Link href={`/${locale}/cart`}>
                  <ShoppingCart className="size-5" aria-hidden />
                </Link>
              </Button>
              <Button asChild variant="ghost" size="icon" className={cn("relative hidden sm:inline-flex", isRouteActive(pathname, `/${locale}/notifications`) && "bg-accent text-foreground")} aria-label={t("notifications")} aria-current={isRouteActive(pathname, `/${locale}/notifications`) ? "page" : undefined}>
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
                    <UserAvatar
                      avatarUrl={user?.avatarUrl}
                      firstName={user?.firstName}
                      lastName={user?.lastName}
                      className="size-6 text-[11px]"
                    />
                    <span className="hidden max-w-28 truncate sm:inline">{user ? `${user.firstName} ${user.lastName}` : t("account")}</span>
                    <ChevronDown className="size-3 opacity-60" aria-hidden />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>{user ? `${user.email}` : ""}</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem className={cn(isRouteActive(pathname, `/${locale}/account`) && "bg-accent font-semibold")} aria-current={isRouteActive(pathname, `/${locale}/account`) ? "page" : undefined} onSelect={() => router.push(`/${locale}/account`)}>{t("profile")}</DropdownMenuItem>
                  <DropdownMenuItem className={cn(isRouteActive(pathname, `/${locale}/orders`) && "bg-accent font-semibold")} aria-current={isRouteActive(pathname, `/${locale}/orders`) ? "page" : undefined} onSelect={() => router.push(`/${locale}/orders`)}>{t("orders")}</DropdownMenuItem>
                  <DropdownMenuItem className={cn(isRouteActive(pathname, `/${locale}/messages`) && "bg-accent font-semibold")} aria-current={isRouteActive(pathname, `/${locale}/messages`) ? "page" : undefined} onSelect={() => router.push(`/${locale}/messages`)}>{t("messages")}</DropdownMenuItem>
                  <DropdownMenuItem className={cn(isRouteActive(pathname, `/${locale}/vendor/create`) && "bg-accent font-semibold")} aria-current={isRouteActive(pathname, `/${locale}/vendor/create`) ? "page" : undefined} onSelect={() => router.push(`/${locale}/vendor/create`)}>{t("becomeVendor")}</DropdownMenuItem>
                  {canViewAdmin && (
                    <DropdownMenuItem className={cn(isRouteActive(pathname, `/${locale}/admin/dashboard`) && "bg-accent font-semibold")} aria-current={isRouteActive(pathname, `/${locale}/admin/dashboard`) ? "page" : undefined} onSelect={() => router.push(`/${locale}/admin/dashboard`)}>{t("admin")}</DropdownMenuItem>
                  )}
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
          <Button variant="ghost" size="icon" className="lg:hidden" aria-expanded={open} aria-controls="mobile-menu" aria-label={t("menu")} onClick={() => setOpen((v) => !v)}>
            {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
          </Button>
        </div>
      </div>

      {open ? (
        <div id="mobile-menu" className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t px-4 py-4 lg:hidden">
          <form onSubmit={submitSearch} className="mb-3 md:hidden" role="search">
            <label htmlFor="mobile-search" className="sr-only">{t("search")}</label>
            <Input id="mobile-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")} />
          </form>
          <nav aria-label="Mobile" className="grid gap-1">
            {links.map((l) => {
              const active = isRouteActive(pathname, l.href);
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  aria-current={active ? "page" : undefined}
                  data-active={active || undefined}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "rounded-md px-3 py-2.5 text-sm font-medium hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active && "bg-accent font-semibold text-foreground",
                  )}
                >
                  {l.label}
                </Link>
              );
            })}
            {isAuthenticated ? (
              <>
                {[
                  { href: `/${locale}/account`, label: t("account") },
                  { href: `/${locale}/cart`, label: t("cart") },
                  { href: `/${locale}/notifications`, label: t("notifications") },
                  { href: `/${locale}/rfq`, label: t("rfq") },
                  { href: `/${locale}/vendor/create`, label: t("becomeVendor") },
                ].map((l) => {
                  const active = isRouteActive(pathname, l.href);
                  return (
                    <Link
                      key={l.href}
                      href={l.href}
                      aria-current={active ? "page" : undefined}
                      data-active={active || undefined}
                      onClick={() => setOpen(false)}
                      className={cn(
                        "rounded-md px-3 py-2.5 text-sm hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        active && "bg-accent font-semibold text-foreground",
                      )}
                    >
                      {l.label}
                    </Link>
                  );
                })}
                {canViewAdmin ? (
                  <Link href={`/${locale}/admin/dashboard`} onClick={() => setOpen(false)} className="rounded-md px-3 py-2.5 text-sm font-medium hover:bg-accent">{t("admin")}</Link>
                ) : null}
                <button type="button" onClick={() => void onLogout()} className="cursor-pointer rounded-md px-3 py-2.5 text-start text-sm hover:bg-accent">{t("logout")}</button>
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
