import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/shared/states";
import { Card } from "@/components/ui/card-badge";
export default async function Page({ params }: { params: Promise<{ locale: string; vendorId: string }> }) {
  const { locale, vendorId } = await params;
  const t = await getTranslations({ locale, namespace: "vendor" });
  return (
    <>
      <PageHeader title={t("team")} />
      <Card className="p-6">
        <p className="font-mono text-sm" dir="ltr">{vendorId}</p>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{t("teamNote")}</p>
        <p className="mt-3 text-xs text-muted-foreground">
          {locale === "ar"
            ? "أذونات المورد المعترف بها من الخادم: vendor.read, vendor.update, vendor.member.*, vendor.role.*, vendor.contractor_profile.* — تُفرض على الخادم لكل طلب."
            : "Recognized vendor permissions (enforced server-side per request): vendor.read, vendor.update, vendor.member.*, vendor.role.*, vendor.contractor_profile.*."}
        </p>
      </Card>
    </>
  );
}
