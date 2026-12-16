import { RfqDetailClient } from "@/components/features/social/social-client";
export default async function RfqDetailPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { id } = await params;
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <RfqDetailClient id={id} />
    </div>
  );
}
