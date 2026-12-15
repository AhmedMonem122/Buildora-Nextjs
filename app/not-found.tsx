import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";

export const metadata: Metadata = {
  title: "404 · Buildora",
  description: "Page not found · الصفحة غير موجودة",
  robots: { index: false, follow: false },
};

const COPY = {
  en: {
    lang: "en",
    dir: "ltr",
    title: "Page not found",
    sub: "The page you requested does not exist.",
    home: "Back to home",
    homeHref: "/en",
    alt: "العربية",
    altHref: "/ar",
    altLang: "ar",
  },
  ar: {
    lang: "ar",
    dir: "rtl",
    title: "الصفحة غير موجودة",
    sub: "الصفحة المطلوبة غير موجودة.",
    home: "العودة إلى الرئيسية",
    homeHref: "/ar",
    alt: "English",
    altHref: "/en",
    altLang: "en",
  },
} as const;

export default async function RootNotFound() {
  const h = await headers();
  const pathname = h.get("x-buildora-pathname") ?? "";
  const locale = pathname === "/ar" || pathname.startsWith("/ar/") ? "ar" : "en";
  const copy = COPY[locale];
  return (
    <html lang={copy.lang} dir={copy.dir}>
      <body style={{ margin: 0, fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif" }}>
        <style>{`
          .nf-shell { min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 2rem; text-align: center; background: #faf8f5; color: #211a13; }
          .nf-code { font-size: 4rem; font-weight: 800; margin: 0; color: #b97a1e; line-height: 1; }
          .nf-title { font-size: 1.75rem; font-weight: 700; margin-top: 1rem; }
          .nf-sub { color: #6b6259; margin-top: 0.5rem; line-height: 1.6; }
          .nf-actions { margin-top: 1.75rem; display: flex; gap: 0.75rem; justify-content: center; flex-wrap: wrap; }
          .nf-primary { display: inline-block; padding: 0.65rem 1.4rem; border-radius: 0.5rem; background: #b97a1e; color: #fff; text-decoration: none; font-weight: 600; }
          .nf-secondary { display: inline-block; padding: 0.65rem 1.4rem; border-radius: 0.5rem; border: 1px solid #d8d0c6; color: inherit; text-decoration: none; font-weight: 600; }
          @media (prefers-color-scheme: dark) {
            .nf-shell { background: #171410; color: #f3ede6; }
            .nf-sub { color: #a89d90; }
            .nf-secondary { border-color: #3d362e; }
          }
        `}</style>
        <main className="nf-shell">
          <div>
            <p className="nf-code">404</p>
            <h1 className="nf-title">{copy.title}</h1>
            <p className="nf-sub">{copy.sub}</p>
            <nav aria-label={copy.home} className="nf-actions">
              <Link className="nf-primary" href={copy.homeHref}>
                {copy.home}
              </Link>
              <Link className="nf-secondary" href={copy.altHref} lang={copy.altLang}>
                {copy.alt}
              </Link>
            </nav>
          </div>
        </main>
      </body>
    </html>
  );
}
