import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/shared/states";
import { ConversationsList } from "@/components/features/social/social-client";
export default async function MessagesPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ vendor?: string }>;
}) {
  const { locale } = await params;
  const { vendor } = await searchParams;
  const t = await getTranslations({ locale, namespace: "social" });
  return (
    <>
      <PageHeader title={t("messages")} />
      <ConversationsList initialVendorId={typeof vendor === "string" ? vendor : ""} />
    </>
  );
}
