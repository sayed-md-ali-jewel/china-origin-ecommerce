import AdminInventoryClient from "@/components/admin/AdminInventoryClient";
import { AdminPage, AdminPageHeader } from "@/components/admin/ui/AdminUI";

export const dynamic = "force-dynamic";

export default function AdminInventoryPage() {
  return (
    <AdminPage>
      <AdminPageHeader
        title="Stock & Inventory Reports"
        description="Search by Style ID, monitor variant stock levels, record stock-in/out/damaged movements, and export reports."
      />

      <AdminInventoryClient />
    </AdminPage>
  );
}
