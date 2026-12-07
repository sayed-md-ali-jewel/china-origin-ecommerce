import AdminRolesClient from "@/components/admin/AdminRolesClient";
import { AdminPage, AdminPageHeader } from "@/components/admin/ui/AdminUI";

export const dynamic = "force-dynamic";

export default function AdminRolesPage() {
  return (
    <AdminPage>
      <AdminPageHeader
        title="Staff Permissions & Audit History"
        description="Manage Admin, Manager, and Sales Staff permissions and review system transaction audit logs."
      />

      <AdminRolesClient />
    </AdminPage>
  );
}
