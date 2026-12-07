import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth/next";
import mongoose from "mongoose";
import { authOptions } from "@/lib/auth";
import connectToDatabase from "@/lib/db";
import Order from "@/models/Order";
import PaymentTransaction from "@/models/PaymentTransaction";
import AuditLog from "@/models/AuditLog";
import AdminOrderDetailsClient from "@/components/admin/AdminOrderDetailsClient";
import { AdminPage } from "@/components/admin/ui/AdminUI";

export const dynamic = "force-dynamic";

export default async function AdminSingleOrderPage({
  params,
}: {
  params: { id: string };
}) {
  const session = await getServerSession(authOptions);
  const role = (session?.user as any)?.role;
  if (!session?.user || !["admin", "manager", "sales_staff"].includes(role)) {
    redirect("/admin");
  }

  await connectToDatabase();
  const { id } = params;
  const query: any = mongoose.Types.ObjectId.isValid(id)
    ? { _id: id }
    : { $or: [{ orderNumber: id }, { invoiceNumber: id }] };

  const order = await Order.findOne(query)
    .populate("user", "name email phone businessName role createdAt")
    .populate("quoteId")
    .lean();

  if (!order) {
    notFound();
  }

  const [paymentTransactions, previousOrdersCount, auditLogs, prevOrder, nextOrder] =
    await Promise.all([
      PaymentTransaction.find({ orderId: order._id }).sort({ createdAt: -1 }).lean(),
      order.user
        ? Order.countDocuments({
            user: (order.user as any)._id || order.user,
            _id: { $ne: order._id },
          })
        : Order.countDocuments({
            customerEmail: order.customerEmail,
            _id: { $ne: order._id },
          }),
      AuditLog.find({ entityId: String(order._id) }).sort({ createdAt: -1 }).limit(50).lean(),
      Order.findOne({ createdAt: { $gt: order.createdAt } })
        .sort({ createdAt: 1 })
        .select("_id orderNumber")
        .lean(),
      Order.findOne({ createdAt: { $lt: order.createdAt } })
        .sort({ createdAt: -1 })
        .select("_id orderNumber")
        .lean(),
    ]);

  return (
    <AdminPage>
      <AdminOrderDetailsClient
        initialOrder={JSON.parse(JSON.stringify(order))}
        initialTransactions={JSON.parse(JSON.stringify(paymentTransactions))}
        initialAuditLogs={JSON.parse(JSON.stringify(auditLogs))}
        previousOrdersCount={previousOrdersCount}
        prevOrder={prevOrder ? JSON.parse(JSON.stringify(prevOrder)) : null}
        nextOrder={nextOrder ? JSON.parse(JSON.stringify(nextOrder)) : null}
        userRole={role}
      />
    </AdminPage>
  );
}
