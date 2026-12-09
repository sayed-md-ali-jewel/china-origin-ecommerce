import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { isStaffRole } from "@/lib/rbac";
import connectToDatabase from "@/lib/db";
import CourierShipment from "@/models/CourierShipment";
import { refreshShipmentStatus } from "@/lib/courier/courier.factory";
import { steadfastService } from "@/lib/courier/providers/steadfast.service";
import { pathaoService } from "@/lib/courier/providers/pathao.service";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || !isStaffRole((session.user as any).role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const { shipmentId } = await req.json();
    if (!shipmentId) {
      return NextResponse.json({ error: "shipmentId is required" }, { status: 400 });
    }

    const shipment = await refreshShipmentStatus(shipmentId);
    return NextResponse.json({ shipment });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to refresh tracking status" },
      { status: 500 }
    );
  }
}

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || !isStaffRole((session.user as any).role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    await connectToDatabase();
    const { searchParams } = new URL(req.url);
    const provider = searchParams.get("provider");
    const consignmentId = searchParams.get("consignmentId");
    const invoice = searchParams.get("invoice");
    const trackingCode = searchParams.get("trackingCode");
    const shipmentId = searchParams.get("shipmentId");

    if (shipmentId) {
      const shipment = await refreshShipmentStatus(shipmentId);
      return NextResponse.json({ shipment });
    }

    if (provider === "steadfast") {
      if (consignmentId) {
        return NextResponse.json(
          await steadfastService.getStatusByConsignmentId(consignmentId)
        );
      }
      if (invoice) {
        return NextResponse.json(await steadfastService.getStatusByInvoice(invoice));
      }
      if (trackingCode) {
        return NextResponse.json(
          await steadfastService.getStatusByTrackingCode(trackingCode)
        );
      }
    }

    if (provider === "pathao" && consignmentId) {
      return NextResponse.json(await pathaoService.getOrderInfo(consignmentId));
    }

    // Fallback: look up local shipment
    const found = await CourierShipment.findOne({
      $or: [
        ...(consignmentId ? [{ consignmentId }] : []),
        ...(invoice ? [{ invoice }] : []),
        ...(trackingCode ? [{ trackingCode }] : []),
      ],
    }).lean();

    if (!found) {
      return NextResponse.json({ error: "Shipment not found" }, { status: 404 });
    }

    return NextResponse.json({ shipment: found });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Tracking lookup failed" },
      { status: 500 }
    );
  }
}
