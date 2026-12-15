import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/shared/states";
import { CreateVendorForm } from "@/components/features/vendor/vendor-client";
export default async function CreateVendorPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "vendor" });
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <PageHeader title={t("createTitle")} sub={t("createSub")} />
      <CreateVendorForm />
    </div>
  );
}
