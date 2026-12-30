"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useTranslations, useLocale } from "next-intl";
import { Store, ArrowRight, BadgeCheck, Package, Layers, Plus, MessageSquare } from "lucide-react";
import { catalogApi } from "@/lib/api/catalog";
import type { PublicVendor } from "@/types/domain";
import { Card } from "@/components/ui/card-badge";
import { Button } from "@/components/ui/button";
import { GridSkeleton, EmptyState, ErrorState } from "@/components/shared/states";
import { Reveal } from "@/components/shared/gsap-reveal";

export function VendorsDirectory({ initialVendors }: { initialVendors?: PublicVendor[] }) {
  const t = useTranslations("vendors");
  const locale = useLocale();
  const q = useQuery({
    queryKey: ["vendors", "public"],
    queryFn: () => catalogApi.publicVendors(),
    initialData: initialVendors,
    staleTime: 60_000,
    retry: false,
  });

  if (q.isPending) return <GridSkeleton count={6} />;
  if (q.isError) return <ErrorState onRetry={() => void q.refetch()} />;
  const vendors = q.data ?? [];
  if (vendors.length === 0) {
    return (
      <EmptyState
        title={t("empty")}
        sub={t("emptySub")}
        action={<Button asChild><Link href={`/${locale}/vendor/create`}><Plus className="size-4" aria-hidden /> {t("cta")}</Link></Button>}
      />
    );
  }

  return (
    <div className="space-y-10">
      <Reveal scroll stagger="[data-reveal-vendor]" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {vendors.map((v) => (
          <Card key={v.id} data-reveal-vendor className="flex flex-col p-6">
            <div className="mb-4 flex items-center gap-3">
              <span className="flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Store className="size-6" aria-hidden />
              </span>
              <div className="min-w-0">
                <h2 className="truncate font-semibold">{v.name}</h2>
                <p className="flex items-center gap-1 text-xs text-emerald-700 dark:text-emerald-300">
                  <BadgeCheck className="size-3.5" aria-hidden /> {t("products", { count: v.productCount })}
                </p>
              </div>
            </div>
            {v.description ? <p className="mb-4 line-clamp-3 text-sm leading-relaxed text-muted-foreground">{v.description}</p> : null}
            <div className="mt-auto flex flex-col gap-3 border-t pt-4">
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Layers className="size-3.5" aria-hidden /> {t("offers", { count: v.offerCount })}
              </span>
              <div className="flex flex-wrap gap-2">
                <Button asChild variant="outline" size="sm" className="flex-1">
                  <Link href={`/${locale}/products?vendor=${encodeURIComponent(v.slug)}`}>
                    {t("viewProducts")} <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden />
                  </Link>
                </Button>
                <Button asChild variant="secondary" size="sm" className="flex-1">
                  <Link href={`/${locale}/messages?vendor=${encodeURIComponent(v.id)}`}>
                    <MessageSquare className="size-4" aria-hidden /> {t("message")}
                  </Link>
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </Reveal>

      <section className="relative overflow-hidden rounded-2xl bg-primary px-6 py-10 text-center text-primary-foreground sm:px-12">
        <Package className="mx-auto mb-3 size-8 opacity-90" aria-hidden />
        <h2 className="text-2xl font-bold sm:text-3xl">{t("cta")}</h2>
        <p className="mx-auto mt-2 max-w-xl opacity-90">{t("ctaSub")}</p>
        <Button asChild size="lg" variant="secondary" className="mt-6">
          <Link href={`/${locale}/vendor/create`}>{t("cta")} <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden /></Link>
        </Button>
      </section>
    </div>
  );
}
