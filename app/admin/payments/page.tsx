import AdminPaymentsClient from "@/components/admin/AdminPaymentsClient";
import { AdminPage, AdminPageHeader } from "@/components/admin/ui/AdminUI";

export const dynamic = "force-dynamic";

export default function AdminPaymentsPage() {
  return (
    <AdminPage>
      <AdminPageHeader
        title="Payments & SSLCommerz Gateway"
        description="Monitor SSLCommerz transactions, inspect validation payloads, and manage Sandbox/Live credentials."
      />
      <AdminPaymentsClient />
    </AdminPage>
  );
}
