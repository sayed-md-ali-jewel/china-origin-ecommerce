import AdminCourierClient from "@/components/admin/AdminCourierClient";
import { AdminPage, AdminPageHeader } from "@/components/admin/ui/AdminUI";

export const dynamic = "force-dynamic";

export default function AdminCourierPage() {
  return (
    <AdminPage>
      <AdminPageHeader
        title="Courier Management & API Integration"
        description="Manage Steadfast & Pathao encrypted credentials, shipments, live tracking sync, COD transactions, and API logs."
      />
      <AdminCourierClient />
    </AdminPage>
  );
}
