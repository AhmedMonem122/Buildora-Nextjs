"use client";
import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card-badge";
import { vendorsApi } from "@/lib/api/commerce";
import { FormSkeleton, StatusBadge } from "@/components/shared/states";

export default function VendorOrdersShipment({ vendorId }: { vendorId: string }) {
  const t = useTranslations("shipments");
  const tc = useTranslations("common");
  const [vendorOrderId, setVendorOrderId] = React.useState("");
  const [carrier, setCarrier] = React.useState("");
  const [tracking, setTracking] = React.useState("");
  const [status, setStatus] = React.useState("SHIPPED");
  const queryClient = useQueryClient();

  const existing = useQuery({
    queryKey: ["shipment", vendorId, vendorOrderId],
    queryFn: () => vendorsApi.getShipment(vendorId, vendorOrderId),
    enabled: vendorOrderId.length >= 8,
    retry: false,
  });

  const save = useMutation({
    mutationFn: async () => {
      if (existing.data) {
        return vendorsApi.updateShipment(vendorId, vendorOrderId, { status, carrier: carrier || undefined, trackingNumber: tracking || undefined });
      }
      return vendorsApi.createShipment(vendorId, vendorOrderId, { carrier: carrier || undefined, trackingNumber: tracking || undefined });
    },
    onSuccess: () => { toast.success(t("saved")); void queryClient.invalidateQueries({ queryKey: ["shipment"] }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : tc("actionFailed")),
  });

  return (
    <Card>
      <CardHeader><CardTitle className="flex items-center gap-2"><Truck className="size-5" aria-hidden /> {t("title")}</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2"><Label htmlFor="vo-id">{t("vendorOrderId")}</Label><Input id="vo-id" dir="ltr" value={vendorOrderId} onChange={(e) => setVendorOrderId(e.target.value)} /></div>
        {existing.isPending && vendorOrderId ? <FormSkeleton /> : null}
        {existing.data ? <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground"><StatusBadge status={existing.data.status} /> {existing.data.carrier ?? ""} {existing.data.trackingNumber ?? ""}</p> : null}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2"><Label htmlFor="carrier">{t("carrier")}</Label><Input id="carrier" value={carrier} onChange={(e) => setCarrier(e.target.value)} /></div>
          <div className="space-y-2"><Label htmlFor="tracking">{t("tracking")}</Label><Input id="tracking" dir="ltr" value={tracking} onChange={(e) => setTracking(e.target.value)} /></div>
          <div className="space-y-2"><Label htmlFor="ship-status">{useTranslations("common")("status")}</Label>
            <select id="ship-status" value={status} onChange={(e) => setStatus(e.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
              <option value="PENDING">PENDING</option><option value="SHIPPED">SHIPPED</option><option value="DELIVERED">DELIVERED</option>
            </select>
          </div>
        </div>
        <Button type="button" loading={save.isPending} disabled={save.isPending || !vendorOrderId.trim()} onClick={() => save.mutate()}>{t("update")}</Button>
      </CardContent>
    </Card>
  );
}
