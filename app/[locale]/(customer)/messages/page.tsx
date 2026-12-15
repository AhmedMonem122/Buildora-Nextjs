import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/shared/states";
import { ConversationsList } from "@/components/features/social/social-client";
export default async function MessagesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "social" });
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader title={t("messages")} />
      <ConversationsList />
    </div>
  );
}
