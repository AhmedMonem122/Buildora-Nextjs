import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/shared/states";
import { Card } from "@/components/ui/card-badge";
import { OrdersList } from "@/components/features/orders/orders-client";
import VendorOrdersShipment from "@/components/features/vendor/shipment-form";
export default async function Page({ params }: { params: Promise<{ locale: string; vendorId: string }> }) {
  const { locale, vendorId } = await params;
  const t = await getTranslations({ locale, namespace: "vendor" });
  return (
    <>
      <PageHeader title={t("orders")} />
      <p className="mb-4 font-mono text-xs text-muted-foreground" dir="ltr">{vendorId}</p>
      <Card className="p-5">
        <p className="mb-4 text-sm text-muted-foreground">
          {locale === "ar"
            ? "طلبات الموردين تظهر ضمن طلبات المشتري حسب المالك. لإدارة الشحنات استخدم نموذج الشحنة أدناه مع معرّف طلب المورد."
            : "Vendor orders surface inside buyer orders by owner. Use the shipment form below with a vendor-order ID to manage fulfillment."}
        </p>
        <OrdersList />
      </Card>
      <div className="mt-6"><VendorOrdersShipment vendorId={vendorId} /></div>
    </>
  );
}
