import { ConversationDetail } from "@/components/features/social/social-client";
export default async function ConversationPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { id } = await params;
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <ConversationDetail id={id} />
    </div>
  );
}
