"use client";
import Link from "next/link";
import Image from "next/image";
import { useTranslations, useLocale } from "next-intl";
import { ArrowRight, BadgeCheck, Calculator, Truck, ShieldCheck, Layers, Store, Search } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { catalogApi } from "@/lib/api/catalog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card-badge";
import { GridSkeleton, EmptyState } from "@/components/shared/states";
import { useAuth } from "@/providers/auth-provider";
import { ProductCard, fallbackImage } from "@/components/features/products/product-card";
import { Reveal } from "@/components/shared/gsap-reveal";

export function HomeHero() {
  const t = useTranslations("home");
  const locale = useLocale();
  const productsQ = useQuery({ queryKey: ["products", "public"], queryFn: () => catalogApi.publicProducts(), staleTime: 60_000, retry: false });
  const categoriesQ = useQuery({ queryKey: ["categories", "public"], queryFn: () => catalogApi.publicCategories(), staleTime: 60_000, retry: false });
  const vendorCount = productsQ.data
    ? new Set(productsQ.data.flatMap((p) => p.offers.map((o) => o.vendorId))).size
    : undefined;
  const categoryCount = categoriesQ.data
    ? categoriesQ.data.reduce((total, root) => total + 1 + (root.children?.length ?? 0), 0)
    : undefined;
  const stats = [
    { v: vendorCount === undefined ? "…" : String(vendorCount), l: t("statsVendors") },
    { v: categoryCount === undefined ? "…" : String(categoryCount), l: t("statsProducts") },
    { v: "24h", l: t("statsSupport") },
  ];
  return (
    <section className="hero-texture border-b bg-muted/30">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-24">
        <Reveal>
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border bg-background px-3 py-1 text-xs font-semibold text-primary">
            <Layers className="size-3.5" aria-hidden /> {t("eyebrow")}
          </p>
          <h1 className="text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">{t("title")}</h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground">{t("subtitle")}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link href={`/${locale}/products`}>{t("ctaPrimary")} <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden /></Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href={`/${locale}/vendor/create`}><Store className="size-4" aria-hidden /> {t("ctaSecondary")}</Link>
            </Button>
          </div>
          <dl className="mt-10 grid grid-cols-3 gap-4 border-t pt-6">
            {stats.map((s) => (
              <div key={s.l}>
                <dt className="text-xs text-muted-foreground">{s.l}</dt>
                <dd className="text-2xl font-bold">{s.v}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
        <Reveal delay={0.12} y={24} className="relative">
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl shadow-2xl">
            <Image
              src="https://images.unsplash.com/photo-1541888946425-d81bb19240f5?auto=format&fit=crop&w=1400&q=80"
              alt=""
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
          <Link href={`/${locale}/vendors`} className="absolute -bottom-5 start-4 flex items-center gap-3 rounded-xl border bg-card p-3 pe-5 shadow-lg transition-shadow hover:shadow-xl sm:start-8">
            <span className="flex size-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
              <BadgeCheck className="size-5" aria-hidden />
            </span>
            <div>
              <p className="text-sm font-semibold">{t("verifiedVendors")}</p>
              <p className="text-xs text-muted-foreground">{t("realOffers")}</p>
            </div>
          </Link>
        </Reveal>
      </div>
    </section>
  );
}

export function HomeCategories() {
  const t = useTranslations("home");
  const tc = useTranslations("catalog");
  const locale = useLocale();
  const q = useQuery({ queryKey: ["categories", "public"], queryFn: () => catalogApi.publicCategories(), staleTime: 60_000 });
  const roots = (q.data ?? []).slice(0, 8);
  return (
    <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{t("featuredCategories")}</h2>
          <p className="mt-1 text-muted-foreground">{t("featuredCategoriesSub")}</p>
        </div>
        <Button asChild variant="ghost" className="hidden sm:inline-flex">
          <Link href={`/${locale}/categories`}>{tc("categoriesTitle")} <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden /></Link>
        </Button>
      </div>
      {q.isPending ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4" aria-hidden>
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-36 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      ) : q.isError || roots.length === 0 ? (
        <EmptyState title={tc("noCategories")} sub={tc("noCategoriesSub")} />
      ) : (
        <Reveal scroll stagger="a[data-reveal-item]" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {roots.map((c, i) => (
            <Link key={c.id} data-reveal-item href={`/${locale}/products?category=${c.id}`} className="group relative overflow-hidden rounded-xl border">
              <div className="relative aspect-[4/3]">
                <Image src={fallbackImage(c.id + c.name)} alt="" fill sizes="(max-width: 640px) 50vw, 25vw" className="object-cover transition-transform duration-300 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                  <p className="font-semibold">{c.name}</p>
                  <p className="text-xs opacity-80">{t("subcategoriesCount", { count: c.children?.length ?? 0 })}</p>
                </div>
              </div>
              <span className="sr-only">{i}</span>
            </Link>
          ))}
        </Reveal>
      )}
    </section>
  );
}

export function HomeProducts() {
  const t = useTranslations("home");
  const tcatalog = useTranslations("catalog");
  const tnav = useTranslations("nav");
  const locale = useLocale();
  const { isAuthenticated } = useAuth();
  const q = useQuery({
    queryKey: ["products", "public"],
    queryFn: () => catalogApi.publicProducts(),
    retry: false,
    staleTime: 30_000,
  });
  const items = (q.data ?? []).slice(0, 6).map((p) => ({
    ...p,
    offers: p.offers.map((o) => ({
      ...o,
      price: String(o.price),
      status: "ACTIVE" as const,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    })),
  }));
  return (
    <section className="border-y bg-muted/30">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{t("featuredProducts")}</h2>
            <p className="mt-1 text-muted-foreground">{t("featuredProductsSub")}</p>
          </div>
          <Button asChild variant="ghost" className="hidden sm:inline-flex">
            <Link href={`/${locale}/products`}>{t("ctaPrimary")} <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden /></Link>
          </Button>
        </div>
        {q.isPending ? (
          <GridSkeleton count={3} />
        ) : q.isError || items.length === 0 ? (
          <EmptyState
            title={tcatalog("noProducts")}
            sub={tcatalog("noProductsPublicSub")}
            action={!isAuthenticated ? <Button asChild><Link href={`/${locale}/login`}>{tnav("login")}</Link></Button> : undefined}
          />
        ) : (
          <Reveal scroll stagger="[data-reveal-card]" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((p) => (
              <div key={p.id} data-reveal-card className="flex flex-col">
                <ProductCard product={p} />
              </div>
            ))}
          </Reveal>
        )}
      </div>
    </section>
  );
}

export function HomeBenefits() {
  const t = useTranslations("home");
  const locale = useLocale();
  const benefits = [
    { icon: BadgeCheck, title: t("benefit1Title"), text: t("benefit1") },
    { icon: Calculator, title: t("benefit2Title"), text: t("benefit2") },
    { icon: Truck, title: t("benefit3Title"), text: t("benefit3") },
    { icon: ShieldCheck, title: t("benefit4Title"), text: t("benefit4") },
  ];
  const steps = [
    { icon: Search, title: t("step1"), text: t("step1d") },
    { icon: Calculator, title: t("step2"), text: t("step2d") },
    { icon: Truck, title: t("step3"), text: t("step3d") },
  ];
  return (
    <>
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <h2 className="mb-8 text-center text-2xl font-bold tracking-tight sm:text-3xl">{t("benefits")}</h2>
        <Reveal scroll stagger="[data-reveal-benefit]" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {benefits.map((b) => (
            <Card key={b.title} data-reveal-benefit className="p-6">
              <span className="mb-4 flex size-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <b.icon className="size-5" aria-hidden />
              </span>
              <h3 className="font-semibold">{b.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{b.text}</p>
            </Card>
          ))}
        </Reveal>
      </section>
      <section className="mx-auto max-w-7xl px-4 pb-14 sm:px-6 lg:px-8">
        <h2 className="mb-8 text-center text-2xl font-bold tracking-tight sm:text-3xl">{t("howItWorks")}</h2>
        <ol className="grid gap-5 md:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s.title} className="relative rounded-xl border bg-card p-6">
              <span className="absolute end-5 top-5 text-4xl font-bold text-muted/60" aria-hidden>{i + 1}</span>
              <s.icon className="mb-3 size-6 text-primary" aria-hidden />
              <h3 className="font-semibold">{s.title}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{s.text}</p>
            </li>
          ))}
        </ol>
        <div className="relative mt-12 overflow-hidden rounded-2xl bg-primary px-6 py-10 text-center text-primary-foreground sm:px-12">
          <h2 className="text-2xl font-bold sm:text-3xl">{t("vendorCtaTitle")}</h2>
          <p className="mx-auto mt-2 max-w-xl opacity-90">{t("vendorCta")}</p>
          <Button asChild size="lg" variant="secondary" className="mt-6">
            <Link href={`/${locale}/vendor/create`}>{t("ctaSecondary")}</Link>
          </Button>
        </div>
        <p className="mt-6 text-center text-xs text-muted-foreground">{t("testimonialNote")}</p>
      </section>
    </>
  );
}
