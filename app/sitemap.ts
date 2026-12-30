import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/env";
import { serverGet } from "@/lib/api/client";
import type { PublicCategoryNode } from "@/types/domain";

const PUBLIC_PATHS = ["", "/about", "/services", "/contact", "/products", "/categories", "/vendors"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const entries: MetadataRoute.Sitemap = [];
  for (const locale of ["en", "ar"] as const) {
    for (const p of PUBLIC_PATHS) {
      entries.push({
        url: `${SITE_URL}/${locale}${p}`,
        lastModified: now,
        alternates: {
          languages: { en: `${SITE_URL}/en${p}`, ar: `${SITE_URL}/ar${p}` },
        },
      });
    }
  }
  try {
    const cats = await serverGet<PublicCategoryNode[]>("/catalog/categories");
    const flat: PublicCategoryNode[] = [];
    const walk = (n: PublicCategoryNode[]) => n.forEach((c) => { flat.push(c); if (c.children?.length) walk(c.children); });
    walk(cats);
    for (const c of flat.slice(0, 200)) {
      entries.push({ url: `${SITE_URL}/en/products?category=${c.id}`, lastModified: now });
      entries.push({ url: `${SITE_URL}/ar/products?category=${c.id}`, lastModified: now });
    }
  } catch {
    // Sitemap still valid without DB-backed entries.
  }
  return entries;
}
