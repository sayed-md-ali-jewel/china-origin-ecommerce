import connectToDatabase from "@/lib/db";
import SizeGuide from "@/models/SizeGuide";
import AdminSizeGuidesClient from "@/components/admin/AdminSizeGuidesClient";
import { AdminPage, AdminPageHeader } from "@/components/admin/ui/AdminUI";

export const dynamic = "force-dynamic";

export default async function AdminSizeGuidesPage() {
  await connectToDatabase();
  const guides = await SizeGuide.find({}).sort({ createdAt: 1 }).lean();

  return (
    <AdminPage>
      <AdminPageHeader
        title="Size Guides & Measurement Charts"
        description="Create and manage reusable garment size charts that can be selected for any product."
      />

      <AdminSizeGuidesClient initialGuides={JSON.parse(JSON.stringify(guides))} />
    </AdminPage>
  );
}
