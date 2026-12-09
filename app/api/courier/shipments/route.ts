import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { isStaffRole } from "@/lib/rbac";
import connectToDatabase from "@/lib/db";
import CourierShipment from "@/models/CourierShipment";
import Order from "@/models/Order";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || !isStaffRole((session.user as any).role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    await connectToDatabase();
    const { searchParams } = new URL(req.url);

    const page = Math.max(1, Number(searchParams.get("page") || 1));
    const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") || 20)));
    const provider = searchParams.get("provider") || "";
    const status = searchParams.get("status") || "";
    const paymentStatus = searchParams.get("paymentStatus") || "";
    const q = (searchParams.get("q") || "").trim();
    const from = searchParams.get("from") || "";
    const to = searchParams.get("to") || "";
    const sortBy = searchParams.get("sortBy") || "bookedAt";
    const sortDir = searchParams.get("sortDir") === "asc" ? 1 : -1;

    const filter: any = {};
    if (provider && ["steadfast", "pathao"].includes(provider)) {
      filter.courierProvider = provider;
    }
    if (status && status !== "all") {
      filter.currentStatus = status;
    }
    if (from || to) {
      filter.bookedAt = {};
      if (from) filter.bookedAt.$gte = new Date(from);
      if (to) {
        const toDate = new Date(to);
        toDate.setHours(23, 59, 59, 999);
        filter.bookedAt.$lte = toDate;
      }
    }
    if (q) {
      const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [
        { orderNumber: regex },
        { consignmentId: regex },
        { trackingCode: regex },
        { recipientName: regex },
        { recipientPhone: regex },
        { invoice: regex },
      ];
    }

    if (paymentStatus && paymentStatus !== "all") {
      const matchingOrders = await Order.find({ paymentStatus }).select("_id").lean();
      filter.orderId = { $in: matchingOrders.map((o: any) => o._id) };
    }

    const allowedSort: Record<string, string> = {
      bookedAt: "bookedAt",
      updatedAt: "updatedAt",
      codAmount: "codAmount",
      deliveryCharge: "deliveryCharge",
      currentStatus: "currentStatus",
    };
    const sortField = allowedSort[sortBy] || "bookedAt";

    const [shipments, total, statsAgg] = await Promise.all([
      CourierShipment.find(filter)
        .sort({ [sortField]: sortDir })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate("orderId", "orderNumber paymentStatus paymentMethod orderStatus totalPrice")
        .lean(),
      CourierShipment.countDocuments(filter),
      CourierShipment.aggregate([
        {
          $group: {
            _id: null,
            totalShipments: { $sum: 1 },
            steadfastCount: {
              $sum: { $cond: [{ $eq: ["$courierProvider", "steadfast"] }, 1, 0] },
            },
            pathaoCount: {
              $sum: { $cond: [{ $eq: ["$courierProvider", "pathao"] }, 1, 0] },
            },
            booked: {
              $sum: { $cond: [{ $eq: ["$currentStatus", "booked"] }, 1, 0] },
            },
            pending: {
              $sum: { $cond: [{ $eq: ["$currentStatus", "pending"] }, 1, 0] },
            },
            pickedUp: {
              $sum: { $cond: [{ $eq: ["$currentStatus", "picked_up"] }, 1, 0] },
            },
            inTransit: {
              $sum: {
                $cond: [
                  { $in: ["$currentStatus", ["in_transit", "out_for_delivery"]] },
                  1,
                  0,
                ],
              },
            },
            delivered: {
              $sum: { $cond: [{ $eq: ["$currentStatus", "delivered"] }, 1, 0] },
            },
            partialDelivered: {
              $sum: { $cond: [{ $eq: ["$currentStatus", "partial_delivered"] }, 1, 0] },
            },
            cancelled: {
              $sum: { $cond: [{ $eq: ["$currentStatus", "cancelled"] }, 1, 0] },
            },
            returned: {
              $sum: { $cond: [{ $eq: ["$currentStatus", "returned"] }, 1, 0] },
            },
            failedBookings: {
              $sum: { $cond: [{ $eq: ["$currentStatus", "failed"] }, 1, 0] },
            },
            totalCodAmount: { $sum: "$codAmount" },
            totalDeliveryCharges: { $sum: "$deliveryCharge" },
          },
        },
      ]),
    ]);

    const stats = statsAgg[0] || {
      totalShipments: 0,
      steadfastCount: 0,
      pathaoCount: 0,
      booked: 0,
      pending: 0,
      pickedUp: 0,
      inTransit: 0,
      delivered: 0,
      partialDelivered: 0,
      cancelled: 0,
      returned: 0,
      failedBookings: 0,
      totalCodAmount: 0,
      totalDeliveryCharges: 0,
    };

    return NextResponse.json({
      shipments,
      stats,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to load shipments" },
      { status: 500 }
    );
  }
}
