import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { canProcessSales } from "@/lib/rbac";
import connectToDatabase from "@/lib/db";
import Order from "@/models/Order";
import AuditLog from "@/models/AuditLog";
import {
  createSteadfastParcel,
  getSteadfastStatus,
  createPathaoParcel,
  getPathaoStatus,
} from "@/lib/courier";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const actor = session?.user as any;
    if (!actor || !canProcessSales(actor.role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    await connectToDatabase();
    const { orderId, provider, recipientCity, recipientZone, itemWeight } = await req.json();

    if (!orderId || !["steadfast", "pathao"].includes(provider)) {
      return NextResponse.json(
        { error: "Valid orderId and provider (steadfast or pathao) required" },
        { status: 400 }
      );
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const addressStr = [
      order.shippingAddress?.street,
      order.shippingAddress?.city,
      order.shippingAddress?.state,
      order.shippingAddress?.postalCode,
    ]
      .filter(Boolean)
      .join(", ");

    const codAmount =
      order.paymentStatus === "paid"
        ? 0
        : order.dueBalance && order.dueBalance > 0
        ? order.dueBalance
        : order.totalPrice;

    const totalQty = (order.items || []).reduce(
      (s: number, it: any) => s + (it.quantity || it.qty || 1),
      0
    );

    const result =
      provider === "steadfast"
        ? await createSteadfastParcel({
            invoice: order.invoiceNumber || order.orderNumber,
            recipientName: order.customerName || "Customer",
            recipientPhone: order.customerPhone || "01700000000",
            recipientAddress: addressStr || "Dhaka, Bangladesh",
            codAmount,
            note: order.notes || "",
          })
        : await createPathaoParcel({
            merchantOrderId: order.orderNumber,
            recipientName: order.customerName || "Customer",
            recipientPhone: order.customerPhone || "01700000000",
            recipientAddress: addressStr || "Dhaka, Bangladesh",
            recipientCity: recipientCity ? Number(recipientCity) : 1,
            recipientZone: recipientZone ? Number(recipientZone) : 1,
            amountToCollect: codAmount,
            itemQuantity: totalQty || 1,
            itemWeight: itemWeight ? Number(itemWeight) : 0.5,
            itemDescription: (order.items || []).map((i: any) => i.title).join(", ").slice(0, 120),
          });

    (order as any).courierProvider = provider;
    (order as any).courierConsignmentId = result.consignmentId;
    (order as any).courierTrackingCode = result.trackingCode;
    (order as any).courierStatus = result.status;
    if (order.orderStatus === "pending" || order.orderStatus === "processing") {
      order.orderStatus = "shipped";
    }
    await order.save();

    await AuditLog.create({
      action: "COURIER_DISPATCH",
      module: "sales",
      entityId: order._id.toString(),
      summary: `Dispatched #${order.orderNumber} via ${provider.toUpperCase()} (CID: ${result.consignmentId})`,
      actorId: actor.id,
      actorName: actor.name || actor.email,
      actorRole: actor.role,
    });

    return NextResponse.json({
      order,
      consignmentId: result.consignmentId,
      trackingCode: result.trackingCode,
      status: result.status,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to dispatch parcel to courier" },
      { status: 500 }
    );
  }
}

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || !canProcessSales((session.user as any).role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    await connectToDatabase();
    const { searchParams } = new URL(req.url);
    const orderId = searchParams.get("orderId");
    if (!orderId) {
      return NextResponse.json({ error: "orderId is required" }, { status: 400 });
    }

    const order = await Order.findById(orderId);
    if (!order || !(order as any).courierConsignmentId || !(order as any).courierProvider) {
      return NextResponse.json(
        { error: "Order has not been dispatched to a courier yet" },
        { status: 404 }
      );
    }

    const provider = (order as any).courierProvider;
    const cid = (order as any).courierConsignmentId;

    const status =
      provider === "steadfast"
        ? await getSteadfastStatus(cid)
        : await getPathaoStatus(cid);

    (order as any).courierStatus = status;
    if (status.toLowerCase().includes("delivered")) {
      order.orderStatus = "delivered";
    }
    await order.save();

    return NextResponse.json({ status, order });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to refresh courier status" },
      { status: 500 }
    );
  }
}
