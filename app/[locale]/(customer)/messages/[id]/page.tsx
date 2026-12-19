import { ConversationDetail } from "@/components/features/social/social-client";
export default async function ConversationPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { id } = await params;
  return <ConversationDetail id={id} />;
}
