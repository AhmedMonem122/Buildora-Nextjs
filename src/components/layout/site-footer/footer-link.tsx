"use client";
import Link from "next/link";
import { useActiveRoute } from "@/hooks/use-active-route";
import { cn } from "@/lib/utils";

export function FooterLink({
  href,
  children,
  className,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  const active = useActiveRoute(href);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      data-active={active || undefined}
      className={cn(
        "rounded-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        active && "font-semibold text-foreground underline underline-offset-4 decoration-primary decoration-2",
        className,
      )}
    >
      {children}
    </Link>
  );
}
