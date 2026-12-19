import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/shared/states";
import { NotificationsList } from "@/components/features/social/social-client";
export default async function NotificationsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "social" });
  return (
    <>
      <PageHeader title={t("notifications")} />
      <NotificationsList />
    </>
  );
}
