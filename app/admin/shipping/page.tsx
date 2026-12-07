import AdminShippingSettingsClient from "@/components/admin/AdminShippingSettingsClient";
import { AdminPage, AdminPageHeader } from "@/components/admin/ui/AdminUI";

export const dynamic = "force-dynamic";

export default function AdminShippingPage() {
  return (
    <AdminPage>
      <AdminPageHeader
        title="Shipping & Delivery Rates"
        description="Configure dynamic Inside Dhaka, Outside Dhaka, Express, Free Shipping threshold, and per-district delivery fees."
      />
      <AdminShippingSettingsClient />
    </AdminPage>
  );
}
