import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/shared/states";
import { AdminDashboard } from "@/components/features/admin/admin-client";
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "admin" });
  return (<><PageHeader title={t("dashboard")} /><AdminDashboard /></>);
}
