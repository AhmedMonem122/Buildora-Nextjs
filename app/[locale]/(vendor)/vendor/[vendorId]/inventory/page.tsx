import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/shared/states";
import { VendorInventory } from "@/components/features/vendor/vendor-client";
export default async function Page({ params }: { params: Promise<{ locale: string; vendorId: string }> }) {
  const { locale, vendorId } = await params;
  const t = await getTranslations({ locale, namespace: "vendor" });
  return (<><PageHeader title={t("inventory")} /><VendorInventory vendorId={vendorId} /></>);
}
