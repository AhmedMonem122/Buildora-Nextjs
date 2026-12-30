import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/shared/states";
import { VendorsDirectory } from "@/components/features/vendors/vendors-directory";
import { serverGet } from "@/lib/api/client";
import type { PublicVendor } from "@/types/domain";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "vendors" });
  return { title: t("title"), description: t("sub") };
}

export default async function VendorsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "vendors" });
  // Server-render the directory so vendor names are in the HTML for SEO and the
  // first paint has no loading skeleton; the client query revalidates on mount.
  let initialVendors: PublicVendor[] | undefined;
  try {
    initialVendors = await serverGet<PublicVendor[]>("/marketplace/vendors");
  } catch {
    initialVendors = undefined;
  }
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader title={t("title")} sub={t("sub")} />
      <VendorsDirectory initialVendors={initialVendors} />
    </div>
  );
}
