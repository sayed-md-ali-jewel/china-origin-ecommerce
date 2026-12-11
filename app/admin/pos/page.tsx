import connectToDatabase from "@/lib/db";
import Product from "@/models/Product";
import User from "@/models/User";
import Order from "@/models/Order";
import AdminPOSClient from "@/components/admin/AdminPOSClient";
import { AdminPage, AdminPageHeader } from "@/components/admin/ui/AdminUI";

export const dynamic = "force-dynamic";

export default async function AdminPOSPage() {
  await connectToDatabase();

  const [products, customers, orders] = await Promise.all([
    Product.find({ isActive: { $ne: false } })
      .select("title slug styleId images category subCategory price basePrice salePrice variants variantsStock colors createdAt")
      .sort({ createdAt: -1 })
      .lean(),
    User.find({ $or: [{ accountType: "wholesale" }, { wholesaleStatus: "approved" }] })
      .select("name email phone businessName")
      .lean(),
    Order.find({}).sort({ createdAt: -1 }).limit(100).lean(),
  ]);

  return (
    <AdminPage>
      <AdminPageHeader
        title="Online & Offline Sales (POS)"
        description="Create retail or wholesale orders across online and offline channels with automatic stock deduction and receipts."
      />

      <AdminPOSClient
        initialProducts={JSON.parse(JSON.stringify(products))}
        initialCustomers={JSON.parse(JSON.stringify(customers))}
        initialOrders={JSON.parse(JSON.stringify(orders))}
      />
    </AdminPage>
  );
}
