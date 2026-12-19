"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { isRouteActive } from "@/lib/routing/active-route";
import { DashboardEntrance } from "@/components/shared/gsap-reveal";
import { Button } from "@/components/ui/button";

export interface ShellLink {
  href: string;
  label: string;
  icon: React.ReactNode;
}

export function DashboardShell({
  title,
  links,
  children,
}: {
  title: string;
  links: ShellLink[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const t = useTranslations("nav");
  const [open, setOpen] = React.useState(false);

  // Close the mobile drawer on any route change (link click, back button, redirect).
  const [menuPath, setMenuPath] = React.useState(pathname);
  if (menuPath !== pathname) {
    setMenuPath(pathname);
    setOpen(false);
  }

  const renderLinks = (onNavigate?: () => void) =>
    links.map((l) => {
      const active = isRouteActive(pathname, l.href);
      return (
        <Link
          key={l.href}
          href={l.href}
          onClick={onNavigate}
          aria-current={active ? "page" : undefined}
          data-active={active || undefined}
          className={cn(
            "flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
            active ? "bg-primary font-semibold text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground",
          )}
        >
          {l.icon}
          <span className="whitespace-nowrap">{l.label}</span>
        </Link>
      );
    });

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-8">
        <aside aria-label={title} className="hidden lg:block">
          <div className="sticky top-20">
            <p className="mb-3 px-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</p>
            <nav aria-label={title} className="flex flex-col gap-1">
              {renderLinks()}
            </nav>
          </div>
        </aside>
        <div className="min-w-0">
          <div className="mb-4 flex items-center gap-2 lg:hidden">
            <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)} aria-haspopup="dialog">
              <Menu className="size-4" aria-hidden /> {t("menu")}
            </Button>
            <span className="truncate text-sm font-semibold text-muted-foreground">{title}</span>
          </div>
          <main className="min-w-0">
            <DashboardEntrance>{children}</DashboardEntrance>
          </main>
        </div>
      </div>

      <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/50 lg:hidden" />
          <DialogPrimitive.Content
            aria-describedby={undefined}
            className="fixed inset-y-0 start-0 z-50 flex w-[min(20rem,calc(100vw-3rem))] flex-col border-e bg-background p-4 shadow-xl lg:hidden"
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <DialogPrimitive.Title className="px-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {title}
              </DialogPrimitive.Title>
              <DialogPrimitive.Close
                aria-label={t("closeMenu")}
                className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
              >
                <X className="size-4" aria-hidden />
              </DialogPrimitive.Close>
            </div>
            <nav aria-label={title} className="flex flex-1 flex-col gap-1 overflow-y-auto">
              {renderLinks(() => setOpen(false))}
            </nav>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </div>
  );
}
