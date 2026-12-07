import AdminReportsClient from "@/components/admin/AdminReportsClient";
import { AdminPage, AdminPageHeader } from "@/components/admin/ui/AdminUI";

export const dynamic = "force-dynamic";

export default function AdminReportsPage() {
  return (
    <AdminPage>
      <AdminPageHeader
        title="Sales Reports & Channel Intelligence"
        description="Daily, monthly, yearly, and custom date-range sales reports with profit, payment breakdown, and PDF/Excel/CSV exports."
      />

      <AdminReportsClient />
    </AdminPage>
  );
}
