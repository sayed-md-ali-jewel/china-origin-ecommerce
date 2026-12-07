import connectToDatabase from "@/lib/db";
import BulkRequest from "@/models/BulkRequest";
import AdminBulkRequestsClient from "@/components/admin/AdminBulkRequestsClient";
import { AdminPage } from "@/components/admin/ui/AdminUI";

export const dynamic = "force-dynamic";

export default async function AdminBulkRequestsPage() {
  await connectToDatabase();

  const requests = await BulkRequest.find({})
    .populate("product", "title slug images price basePrice")
    .sort({ createdAt: -1 })
    .lean();

  return (
    <AdminPage>
      <AdminBulkRequestsClient initialRequests={JSON.parse(JSON.stringify(requests))} />
    </AdminPage>
  );
}

