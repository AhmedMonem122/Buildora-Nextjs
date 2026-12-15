"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { isRouteActive } from "@/lib/routing/active-route";
import { DashboardEntrance } from "@/components/shared/gsap-reveal";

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
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="sr-only">{title}</h1>
      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside aria-label={title}>
          <p className="mb-3 px-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</p>
          <nav className="flex gap-1 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0">
            {links.map((l) => {
              const active = isRouteActive(pathname, l.href);
              return (
                <Link
                  key={l.href}
                  href={l.href}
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
            })}
          </nav>
        </aside>
        <main className="min-w-0">
          <DashboardEntrance>{children}</DashboardEntrance>
        </main>
      </div>
    </div>
  );
}
