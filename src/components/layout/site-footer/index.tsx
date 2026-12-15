import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { Building2, Mail, ShieldCheck, Truck, BadgeCheck } from "lucide-react";

export function SiteFooter() {
  const t = useTranslations("nav");
  const tf = useTranslations("footer");
  const locale = useLocale();
  return (
    <footer className="border-t bg-muted/40">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4 lg:px-8">
        <div className="md:col-span-2">
          <Link href={`/${locale}`} className="flex items-center gap-2 font-bold text-lg">
            <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Building2 className="size-5" aria-hidden />
            </span>
            Buildora
          </Link>
          <p className="mt-3 max-w-sm text-sm text-muted-foreground">{tf("tagline")}</p>
          <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
            <li className="flex items-center gap-2"><BadgeCheck className="size-4 text-primary" aria-hidden />{locale === "ar" ? "موردون موثّقون" : "Verified vendors"}</li>
            <li className="flex items-center gap-2"><Truck className="size-4 text-primary" aria-hidden />{locale === "ar" ? "شحن متتبع لكل مورد" : "Per-vendor tracked shipping"}</li>
            <li className="flex items-center gap-2"><ShieldCheck className="size-4 text-primary" aria-hidden />{locale === "ar" ? "دفع تجريبي آمن" : "Secure demo payments"}</li>
          </ul>
        </div>
        <nav aria-label="Footer">
          <h2 className="font-semibold">{locale === "ar" ? "التنقل" : "Navigate"}</h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link className="text-muted-foreground hover:text-foreground" href={`/${locale}/products`}>{t("products")}</Link></li>
            <li><Link className="text-muted-foreground hover:text-foreground" href={`/${locale}/categories`}>{t("categories")}</Link></li>
            <li><Link className="text-muted-foreground hover:text-foreground" href={`/${locale}/about`}>{t("about")}</Link></li>
            <li><Link className="text-muted-foreground hover:text-foreground" href={`/${locale}/services`}>{t("services")}</Link></li>
            <li><Link className="text-muted-foreground hover:text-foreground" href={`/${locale}/contact`}>{t("contact")}</Link></li>
          </ul>
        </nav>
        <div>
          <h2 className="font-semibold">{locale === "ar" ? "الحساب" : "Account"}</h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link className="text-muted-foreground hover:text-foreground" href={`/${locale}/login`}>{t("login")}</Link></li>
            <li><Link className="text-muted-foreground hover:text-foreground" href={`/${locale}/register`}>{t("register")}</Link></li>
            <li><Link className="text-muted-foreground hover:text-foreground" href={`/${locale}/vendor/create`}>{t("becomeVendor")}</Link></li>
            <li className="flex items-center gap-2 text-muted-foreground"><Mail className="size-4" aria-hidden /> hello@buildora.demo</li>
          </ul>
        </div>
      </div>
      <div className="border-t py-4">
        <p className="mx-auto max-w-7xl px-4 text-xs text-muted-foreground sm:px-6 lg:px-8">
          © {new Date().getFullYear()} Buildora — {tf("rights")}
        </p>
      </div>
    </footer>
  );
}
