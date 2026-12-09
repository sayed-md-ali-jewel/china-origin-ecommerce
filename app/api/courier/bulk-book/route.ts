import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { canProcessSales } from "@/lib/rbac";
import AuditLog from "@/models/AuditLog";
import { bookBulkShipments } from "@/lib/courier/courier.factory";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const actor = session?.user as any;
    if (!actor || !canProcessSales(actor.role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const body = await req.json();
    const orderIds: string[] = Array.isArray(body.orderIds) ? body.orderIds : [];
    const provider = body.provider;

    if (!orderIds.length || !["steadfast", "pathao"].includes(provider)) {
      return NextResponse.json(
        { error: "orderIds array and valid provider (steadfast or pathao) are required" },
        { status: 400 }
      );
    }

    const result = await bookBulkShipments({
      orderIds,
      provider,
      storeId: body.storeId,
      recipientCity: body.recipientCity ? Number(body.recipientCity) : undefined,
      recipientZone: body.recipientZone ? Number(body.recipientZone) : undefined,
      weight: body.weight ? Number(body.weight) : undefined,
    });

    await AuditLog.create({
      action: "COURIER_BULK_BOOKING",
      module: "sales",
      entityId: "bulk",
      summary: `Bulk booked ${result.succeeded.length}/${orderIds.length} orders via ${provider.toUpperCase()}`,
      actorId: actor.id,
      actorName: actor.name || actor.email,
      actorRole: actor.role,
    });

    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Bulk booking failed" },
      { status: 500 }
    );
  }
}
