import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { canProcessSales } from "@/lib/rbac";
import AuditLog from "@/models/AuditLog";
import { bookSingleShipment } from "@/lib/courier/courier.factory";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const actor = session?.user as any;
    if (!actor || !canProcessSales(actor.role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const body = await req.json();
    if (!body.orderId || !["steadfast", "pathao"].includes(body.provider)) {
      return NextResponse.json(
        { error: "Valid orderId and provider are required" },
        { status: 400 }
      );
    }

    const { shipment, order } = await bookSingleShipment(body);

    await AuditLog.create({
      action: "COURIER_BOOKING",
      module: "sales",
      entityId: String(order._id),
      summary: `Booked #${order.orderNumber} via ${body.provider.toUpperCase()} (CID: ${shipment.consignmentId})`,
      actorId: actor.id,
      actorName: actor.name || actor.email,
      actorRole: actor.role,
    });

    return NextResponse.json({ shipment, order }, { status: 201 });
  } catch (error: any) {
    const msg = error?.message || "Failed to book courier shipment";
    return NextResponse.json(
      { error: msg },
      { status: msg.includes("already has an active") ? 409 : 500 }
    );
  }
}
