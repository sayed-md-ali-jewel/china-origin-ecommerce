import AdminSiteSettingsClient from "@/components/admin/AdminSiteSettingsClient";
import { AdminPage, AdminPageHeader } from "@/components/admin/ui/AdminUI";

export const dynamic = "force-dynamic";

export default function AdminSiteSettingsPage() {
  return (
    <AdminPage>
      <AdminPageHeader
        title="Header & Footer Settings"
        description="Manage website logos, dynamic navigation menus, dropdowns, footer columns, newsletter, and contact details."
      />
      <AdminSiteSettingsClient />
    </AdminPage>
  );
}
