import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { HomeHero, HomeCategories, HomeProducts, HomeBenefits } from "@/components/features/home/home-sections";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return { title: t("title"), description: t("description") };
}

export default function HomePage() {
  return (
    <>
      <HomeHero />
      <HomeCategories />
      <HomeProducts />
      <HomeBenefits />
    </>
  );
}
