import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { isStaffRole } from "@/lib/rbac";
import connectToDatabase from "@/lib/db";
import CourierTransaction from "@/models/CourierTransaction";
import { steadfastService } from "@/lib/courier/providers/steadfast.service";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || !isStaffRole((session.user as any).role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    await connectToDatabase();
    const { searchParams } = new URL(req.url);
    const provider = searchParams.get("provider") || "";
    const page = Math.max(1, Number(searchParams.get("page") || 1));
    const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") || 25)));

    const filter: any = {};
    if (provider && ["steadfast", "pathao"].includes(provider)) {
      filter.courierProvider = provider;
    }

    const [transactions, total, summaryAgg] = await Promise.all([
      CourierTransaction.find(filter)
        .sort({ transactionDate: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      CourierTransaction.countDocuments(filter),
      CourierTransaction.aggregate([
        { $match: filter },
        {
          $group: {
            _id: "$transactionType",
            totalAmount: { $sum: "$transactionAmount" },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    return NextResponse.json({
      transactions,
      summary: summaryAgg,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to load courier transactions" },
      { status: 500 }
    );
  }
}

export async function POST() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || !isStaffRole((session.user as any).role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    await connectToDatabase();
    const payments = await steadfastService.getPayments();
    let synced = 0;

    for (const p of payments) {
      const paymentId = String(p.id || p.payment_id || "");
      if (!paymentId) continue;
      await CourierTransaction.findOneAndUpdate(
        { courierProvider: "steadfast", paymentId },
        {
          $set: {
            courierProvider: "steadfast",
            paymentId,
            transactionAmount: Number(p.amount ?? p.cod_amount ?? 0),
            transactionType: "payout",
            paymentStatus: "settled",
            transactionDate: p.created_at ? new Date(p.created_at) : new Date(),
            notes: p.note || "Steadfast merchant payout",
            raw: p,
          },
        },
        { upsert: true }
      );
      synced++;
    }

    return NextResponse.json({ synced, totalFetched: payments.length });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to sync courier payments" },
      { status: 500 }
    );
  }
}
