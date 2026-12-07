import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import connectToDatabase from "@/lib/db";
import Order from "@/models/Order";
import { processValidatedOrder } from "@/lib/createOrder";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    await connectToDatabase();
    const userId = (session.user as any).id;
    const role = (session.user as any).role;

    const { searchParams } = new URL(req.url);
    const orderType = searchParams.get("orderType"); // "retail" | "bulk"
    const orderStatus = searchParams.get("orderStatus");
    const paymentStatus = searchParams.get("paymentStatus");
    const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
    const limit = Math.max(1, parseInt(searchParams.get("limit") || "10"));

    const query: any = {};

    if (role === "admin") {
      if (orderType) query.orderType = orderType;
      if (orderStatus) query.orderStatus = orderStatus;
      if (paymentStatus) query.paymentStatus = paymentStatus;
    } else {
      query.user = userId;
      if (orderType) query.orderType = orderType;
    }

    const skip = (page - 1) * limit;

    const [orders, total] = await Promise.all([
      Order.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Order.countDocuments(query),
    ]);

    return NextResponse.json({
      orders,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to fetch orders" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const body = await req.json();

    const result = await processValidatedOrder(body, {
      userId: session?.user ? (session.user as any).id : undefined,
      commit: true,
    });

    const order = result.order!;
    return NextResponse.json(
      {
        message: "Order placed successfully",
        orderId: order._id,
        orderNumber: order.orderNumber,
        invoiceNumber: order.invoiceNumber,
        totalPrice: order.totalPrice,
        advancePaid: order.advancePaid,
        dueBalance: order.dueBalance,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Order creation error:", error);
    const message = error.message || "Failed to process order";
    const status =
      message.includes("required") ||
      message.includes("Stock") ||
      message.includes("Insufficient stock") ||
      message.includes("MOQ") ||
      message.includes("at least one item") ||
      message.includes("not found")
        ? 400
        : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
