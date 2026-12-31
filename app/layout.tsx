import { Inter, IBM_Plex_Sans_Arabic } from "next/font/google";
import { headers } from "next/headers";
import { isLocale, localeDir } from "@/i18n/routing";
import { HtmlAttributes } from "@/components/layout/html-attributes";
import { ThemeScript } from "@/components/layout/theme-script";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans-latin", display: "swap" });
const arabic = IBM_Plex_Sans_Arabic({ subsets: ["arabic"], weight: ["400", "500", "600", "700"], variable: "--font-sans-arabic", display: "swap" });

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const h = await headers();
  const pathname = h.get("x-buildora-pathname") ?? "";
  const segments = pathname.split("/").filter(Boolean);
  const urlLocale = segments[0] === "ar" || segments[0] === "en" ? segments[0] : "en";
  const locale = isLocale(urlLocale) ? urlLocale : "en";
  return (
    <html lang={locale} dir={localeDir(locale)} suppressHydrationWarning className={`${inter.variable} ${arabic.variable}`}>
      <head>
        <ThemeScript />
      </head>
      <HtmlAttributes />
      <body className="min-h-full flex flex-col font-sans antialiased">{children}</body>
    </html>
  );
}
