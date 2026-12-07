import connectToDatabase from "@/lib/db";
import Order from "@/models/Order";
import AdminCourierClient from "@/components/admin/AdminCourierClient";
import { AdminPage, AdminPageHeader } from "@/components/admin/ui/AdminUI";

export const dynamic = "force-dynamic";

export default async function AdminCourierPage() {
  await connectToDatabase();
  const orders = await Order.find({ orderStatus: { $ne: "cancelled" } })
    .sort({ createdAt: -1 })
    .limit(60)
    .lean();

  return (
    <AdminPage>
      <AdminPageHeader
        title="Steadfast & Pathao Courier Integration"
        description="Dispatch orders directly to Steadfast or Pathao Courier, track live consignment status, and manage API keys."
      />

      <AdminCourierClient initialOrders={JSON.parse(JSON.stringify(orders))} />
    </AdminPage>
  );
}
