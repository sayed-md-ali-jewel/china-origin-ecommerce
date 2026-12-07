import connectToDatabase from "@/lib/db";
import User from "@/models/User";
import AdminWholesaleClient from "@/components/admin/AdminWholesaleClient";
import { AdminPage, AdminPageHeader } from "@/components/admin/ui/AdminUI";

export const dynamic = "force-dynamic";

export default async function AdminWholesalePage() {
  await connectToDatabase();
  const wholesaleUsers = await User.find({
    $or: [
      { accountType: "wholesale" },
      { wholesaleStatus: { $in: ["pending", "approved", "rejected"] } },
    ],
  })
    .sort({ updatedAt: -1 })
    .lean();

  return (
    <AdminPage>
      <AdminPageHeader
        title="B2B Wholesale Accounts & Partner Credentials"
        description="Verify company tax identification, approve corporate lines, and configure individual commercial discounts."
      />

      <AdminWholesaleClient initialUsers={JSON.parse(JSON.stringify(wholesaleUsers))} />
    </AdminPage>
  );
}

