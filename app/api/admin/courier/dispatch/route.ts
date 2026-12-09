import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { canProcessSales } from "@/lib/rbac";
import connectToDatabase from "@/lib/db";
import Order from "@/models/Order";
import CourierShipment from "@/models/CourierShipment";
import AuditLog from "@/models/AuditLog";
import {
  bookSingleShipment,
  refreshShipmentStatus,
} from "@/lib/courier/courier.factory";
import { steadfastService } from "@/lib/courier/providers/steadfast.service";
import { pathaoService } from "@/lib/courier/providers/pathao.service";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const actor = session?.user as any;
    if (!actor || !canProcessSales(actor.role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const body = await req.json();
    const {
      orderId,
      provider,
      storeId,
      recipientName,
      recipientPhone,
      recipientAddress,
      recipientCity,
      recipientZone,
      recipientArea,
      cityName,
      zoneName,
      areaName,
      codAmount,
      itemWeight,
      weight,
      note,
      itemDescription,
      allowReplacement,
    } = body;

    if (!orderId || !["steadfast", "pathao"].includes(provider)) {
      return NextResponse.json(
        { error: "Valid orderId and provider (steadfast or pathao) required" },
        { status: 400 }
      );
    }

    const { shipment, order } = await bookSingleShipment({
      orderId,
      provider,
      storeId,
      recipientName,
      recipientPhone,
      recipientAddress,
      recipientCity: recipientCity ? Number(recipientCity) : undefined,
      recipientZone: recipientZone ? Number(recipientZone) : undefined,
      recipientArea: recipientArea ? Number(recipientArea) : undefined,
      cityName,
      zoneName,
      areaName,
      codAmount: typeof codAmount === "number" ? codAmount : undefined,
      weight: Number(weight || itemWeight || 0.5),
      note,
      itemDescription,
      allowReplacement: Boolean(allowReplacement),
    });

    await AuditLog.create({
      action: "COURIER_DISPATCH",
      module: "sales",
      entityId: order._id.toString(),
      summary: `Dispatched #${order.orderNumber} via ${provider.toUpperCase()} (CID: ${shipment.consignmentId})`,
      actorId: actor.id,
      actorName: actor.name || actor.email,
      actorRole: actor.role,
    });

    return NextResponse.json({
      order,
      shipment,
      consignmentId: shipment.consignmentId,
      trackingCode: shipment.trackingCode,
      status: shipment.courierStatus,
    });
  } catch (error: any) {
    const msg = error?.message || "Failed to dispatch parcel to courier";
    const status = msg.includes("already has an active") ? 409 : 500;
    return NextResponse.json({ error: msg }, { status });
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
      return NextResponse.json({ error: "orderId required" }, { status: 400 });
    }

    const shipment = await CourierShipment.findOne({ orderId }).sort({ createdAt: -1 });
    if (shipment) {
      const updated = await refreshShipmentStatus(String(shipment._id));
      const order = await Order.findById(orderId);
      return NextResponse.json({
        courierStatus: updated.courierStatus,
        normalizedStatus: updated.currentStatus,
        shipment: updated,
        order,
      });
    }

    const order = await Order.findById(orderId);
    if (!order || !(order as any).courierConsignmentId) {
      return NextResponse.json({ error: "No courier consignment found" }, { status: 404 });
    }

    const provider = (order as any).courierProvider;
    const cid = (order as any).courierConsignmentId;
    const status =
      provider === "steadfast"
        ? (await steadfastService.getStatusByConsignmentId(cid)).deliveryStatus
        : (await pathaoService.getOrderInfo(cid)).orderStatus;

    (order as any).courierStatus = status;
    await order.save();

    return NextResponse.json({ courierStatus: status, order });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to sync courier status" },
      { status: 500 }
    );
  }
}
