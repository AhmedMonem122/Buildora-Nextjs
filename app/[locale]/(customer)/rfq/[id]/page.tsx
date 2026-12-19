import { RfqDetailClient } from "@/components/features/social/social-client";
export default async function RfqDetailPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { id } = await params;
  return <RfqDetailClient id={id} />;
}
