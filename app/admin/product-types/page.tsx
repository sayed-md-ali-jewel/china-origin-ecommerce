import connectToDatabase from "@/lib/db";
import ProductType, { ensureDefaultProductTypes } from "@/models/ProductType";
import Department, { ensureDefaultDepartments } from "@/models/Department";
import AdminProductTypesClient from "@/components/admin/AdminProductTypesClient";
import { AdminPage, AdminPageHeader } from "@/components/admin/ui/AdminUI";

export const dynamic = "force-dynamic";

export default async function AdminProductTypesPage() {
  await connectToDatabase();
  await ensureDefaultProductTypes();
  await ensureDefaultDepartments();

  const [productTypes, departments] = await Promise.all([
    ProductType.find({}).sort({ order: 1, name: 1 }).lean(),
    Department.find({}).sort({ order: 1, name: 1 }).select("name slug").lean(),
  ]);

  return (
    <AdminPage>
      <AdminPageHeader
        title="Product Types"
        description="Manage dynamic product types used in Product Add/Edit and Header Mega Menus."
      />
      <AdminProductTypesClient
        initialProductTypes={JSON.parse(JSON.stringify(productTypes))}
        departments={JSON.parse(JSON.stringify(departments))}
      />
    </AdminPage>
  );
}
