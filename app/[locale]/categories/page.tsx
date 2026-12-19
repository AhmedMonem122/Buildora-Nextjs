import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { serverGet } from "@/lib/api/client";
import { PageHeader } from "@/components/shared/states";
import { Card } from "@/components/ui/card-badge";
import type { PublicCategoryNode } from "@/types/domain";
import { Reveal } from "@/components/shared/gsap-reveal";

export default async function CategoriesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "catalog" });
  let roots: PublicCategoryNode[] = [];
  try {
    roots = await serverGet<PublicCategoryNode[]>("/catalog/categories");
  } catch {
    roots = [];
  }
  const flat: PublicCategoryNode[] = [];
  const walk = (nodes: PublicCategoryNode[], depth = 0) =>
    nodes.forEach((n) => {
      flat.push({ ...n, name: `${"— ".repeat(depth)}${n.name}` });
      if (n.children?.length) walk(n.children, depth + 1);
    });
  walk(roots);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader title={t("categoriesTitle")} sub={flat.length ? undefined : t("noCategoriesSub")} />
      {flat.length === 0 ? (
        <Card className="p-8 text-center text-muted-foreground">{t("noCategories")}</Card>
      ) : (
        <Reveal scroll stagger="[data-reveal-item]" className="divide-y overflow-hidden rounded-xl border bg-card">
          {flat.map((c) => (
            <div key={c.id} data-reveal-item>
              <Link href={`/${locale}/products?category=${c.id}`} className="flex items-center gap-2 px-4 py-3.5 transition-colors hover:bg-accent">
                <span className="flex-1 font-medium">{c.name}</span>
                <span className="text-xs text-muted-foreground">{c.children?.length ?? 0}</span>
                <ChevronRight className="size-4 text-muted-foreground rtl:-scale-x-100" aria-hidden />
              </Link>
            </div>
          ))}
        </Reveal>
      )}
    </div>
  );
}
