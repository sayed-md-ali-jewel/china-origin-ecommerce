import connectToDatabase from "@/lib/db";
import Banner from "@/models/Banner";
import AdminBannersClient from "@/components/admin/AdminBannersClient";
import { AdminPage, AdminPageHeader } from "@/components/admin/ui/AdminUI";

export const dynamic = "force-dynamic";

export default async function AdminBannersPage() {
  await connectToDatabase();
  const banners = await Banner.find({}).sort({ order: 1, createdAt: -1 }).lean();

  return (
    <AdminPage>
      <AdminPageHeader
        title="Banners & Promotional Sliders"
        description="Manage homepage hero sliders, mid-page promotional banners, and campaign links."
      />
      <AdminBannersClient initialBanners={JSON.parse(JSON.stringify(banners))} />
    </AdminPage>
  );
}
