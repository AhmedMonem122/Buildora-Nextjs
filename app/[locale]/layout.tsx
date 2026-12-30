import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getMessages, getTranslations } from "next-intl/server";
import { routing, isLocale, localeDir } from "@/i18n/routing";
import { AppProviders } from "@/providers/app-providers";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import "../globals.css";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {  const { locale } = await params;
  const messages = (await import(`@/i18n/messages/${locale}.json`)).default as {
    meta: { title: string; description: string };
  };
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  return {
    metadataBase: new URL(siteUrl),
    title: { default: messages.meta.title, template: "%s · Buildora" },
    description: messages.meta.description,
    alternates: {
      canonical: `${siteUrl}/${locale}`,
      languages: { en: `${siteUrl}/en`, ar: `${siteUrl}/ar` },
    },
    openGraph: {
      type: "website",
      locale: locale === "ar" ? "ar_EG" : "en_US",
      url: `${siteUrl}/${locale}`,
      siteName: "Buildora",
      title: messages.meta.title,
      description: messages.meta.description,
    },
    twitter: { card: "summary_large_image", title: messages.meta.title, description: messages.meta.description },
    icons: {
      icon: [
        { url: "/icon.svg", type: "image/svg+xml" },
        { url: "/icon.png", type: "image/png", sizes: "512x512" },
      ],
      apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
      shortcut: [{ url: "/favicon.ico" }],
    },
    robots: { index: true, follow: true },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const messages = await getMessages({ locale });
  const dir = localeDir(locale);
  const tNav = await getTranslations({ locale, namespace: "nav" });
  return (
    <AppProviders locale={locale} messages={messages}>
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground">
        {tNav("skipToContent")}
      </a>
      <SiteHeader />
      <div id="main-content" className={`flex-1 ${dir === "rtl" ? "rtl" : "ltr"}`}>
        {children}
      </div>
      <SiteFooter />
    </AppProviders>
  );
}
