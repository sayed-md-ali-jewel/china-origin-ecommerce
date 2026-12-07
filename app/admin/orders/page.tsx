import connectToDatabase from "@/lib/db";
import Order from "@/models/Order";
import AdminOrdersClient from "@/components/admin/AdminOrdersClient";
import { AdminPage, AdminPageHeader } from "@/components/admin/ui/AdminUI";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  await connectToDatabase();
  const orders = await Order.find({}).sort({ createdAt: -1 }).lean();

  return (
    <AdminPage>
      <AdminPageHeader
        title="Order Processing & Dispatch"
        description="Fulfill retail shipments and track commercial B2B batch production."
      />

      <AdminOrdersClient initialOrders={JSON.parse(JSON.stringify(orders))} />
    </AdminPage>
  );
}

