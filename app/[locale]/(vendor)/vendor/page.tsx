import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "vendor" });
  return { title: t("title") };
}

/**
 * Index route for `/vendor`. The surrounding layout renders the membership
 * picker / empty state and redirects single-vendor members to their dashboard,
 * so this page itself has no content.
 */
export default function VendorIndexPage() {
  return null;
}
