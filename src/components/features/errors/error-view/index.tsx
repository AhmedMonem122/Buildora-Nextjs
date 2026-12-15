"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowLeft, Compass, Home, RotateCcw, ShieldX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/shared/gsap-reveal";

export type ErrorVariant = "notFound" | "forbidden" | "error";

const ICONS = {
  notFound: Compass,
  forbidden: ShieldX,
  error: AlertTriangle,
} as const;

export function ErrorView({
  variant,
  code,
  title,
  subtitle,
  homeHref,
  homeLabel,
  backLabel,
  retryLabel,
  onRetry,
}: {
  variant: ErrorVariant;
  code: string;
  title: string;
  subtitle: string;
  homeHref: string;
  homeLabel: string;
  backLabel?: string;
  retryLabel?: string;
  onRetry?: () => void;
}) {
  const router = useRouter();
  const Icon = ICONS[variant];
  return (
    <Reveal>
      <div className="mx-auto flex max-w-2xl flex-col items-center px-4 py-20 text-center sm:py-28">
        <p className="text-6xl font-extrabold tracking-tight text-primary sm:text-7xl" aria-hidden>
          {code}
        </p>
        <span className="mt-6 flex size-16 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Icon className="size-8" aria-hidden />
        </span>
        <h1 className="mt-6 text-3xl font-bold tracking-tight">{title}</h1>
        <p className="mt-3 max-w-md leading-relaxed text-muted-foreground">{subtitle}</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button asChild size="lg">
            <Link href={homeHref}>
              <Home className="size-4" aria-hidden /> {homeLabel}
            </Link>
          </Button>
          {onRetry && retryLabel ? (
            <Button type="button" size="lg" variant="outline" onClick={onRetry}>
              <RotateCcw className="size-4" aria-hidden /> {retryLabel}
            </Button>
          ) : null}
          {backLabel ? (
            <Button type="button" size="lg" variant="ghost" onClick={() => router.back()}>
              <ArrowLeft className="size-4 rtl:-scale-x-100" aria-hidden /> {backLabel}
            </Button>
          ) : null}
        </div>
      </div>
    </Reveal>
  );
}
