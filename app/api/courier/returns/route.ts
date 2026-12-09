import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { canProcessSales, isStaffRole } from "@/lib/rbac";
import connectToDatabase from "@/lib/db";
import CourierShipment from "@/models/CourierShipment";
import Order from "@/models/Order";
import { steadfastService } from "@/lib/courier/providers/steadfast.service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || !isStaffRole((session.user as any).role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const returns = await steadfastService.getReturnRequests().catch(() => []);
    return NextResponse.json({ returns });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to load return requests" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || !canProcessSales((session.user as any).role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    await connectToDatabase();
    const { shipmentId, reason, action } = await req.json();
    if (!shipmentId) {
      return NextResponse.json({ error: "shipmentId is required" }, { status: 400 });
    }

    const shipment = await CourierShipment.findById(shipmentId);
    if (!shipment) {
      return NextResponse.json({ error: "Shipment not found" }, { status: 404 });
    }

    if (action === "cancel") {
      // Neither Steadfast v1 nor Pathao Aladdin v1 exposes a public merchant cancel endpoint
      return NextResponse.json(
        {
          supported: false,
          error: `${shipment.courierProvider.toUpperCase()} public API does not support direct parcel cancellation after booking. Please cancel from the ${shipment.courierProvider} merchant portal or submit a return request.`,
        },
        { status: 400 }
      );
    }

    if (shipment.courierProvider === "pathao") {
      return NextResponse.json(
        {
          supported: false,
          error:
            "Pathao Aladdin v1 API does not provide a separate return-request creation endpoint. Returns are tracked automatically via order status sync.",
        },
        { status: 400 }
      );
    }

    const res = await steadfastService.createReturnRequest(
      {
        consignmentId: shipment.consignmentId || undefined,
        invoice: shipment.invoice || undefined,
        trackingCode: shipment.trackingCode || undefined,
        reason: reason || "Customer return request",
      },
      { orderId: String(shipment.orderId), shipmentId: String(shipment._id) }
    );

    shipment.returnRequestId = String(res?.id || res?.data?.id || "");
    shipment.returnStatus = String(res?.status || "requested");
    shipment.returnReason = reason || "Customer return request";
    shipment.trackingHistory.push({
      status: "return_requested",
      normalizedStatus: shipment.currentStatus,
      message: `Steadfast return requested: ${shipment.returnReason}`,
      timestamp: new Date(),
    });
    await shipment.save();

    await Order.findByIdAndUpdate(shipment.orderId, {
      returnReason: shipment.returnReason,
    });

    return NextResponse.json({ shipment, response: res });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to process return request" },
      { status: 500 }
    );
  }
}
