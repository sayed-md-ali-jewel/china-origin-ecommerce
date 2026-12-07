import connectToDatabase from "@/lib/db";
import Department, { ensureDefaultDepartments } from "@/models/Department";
import AdminDepartmentsClient from "@/components/admin/AdminDepartmentsClient";
import { AdminPage, AdminPageHeader } from "@/components/admin/ui/AdminUI";

export const dynamic = "force-dynamic";

export default async function AdminDepartmentsPage() {
  await connectToDatabase();
  await ensureDefaultDepartments();
  const departments = await Department.find({})
    .sort({ order: 1, createdAt: 1 })
    .lean();

  return (
    <AdminPage>
      <AdminPageHeader
        title="Shop By Department"
        description="Manage homepage department collections, cover images, subcategories, ordering, and visibility."
      />
      <AdminDepartmentsClient
        initialDepartments={JSON.parse(JSON.stringify(departments))}
      />
    </AdminPage>
  );
}
