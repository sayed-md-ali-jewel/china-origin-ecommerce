import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/db";
import Order from "@/models/Order";

export async function GET(req: Request) {
  try {
    await connectToDatabase();
    const { searchParams } = new URL(req.url);
    const query = (searchParams.get("query") || "").trim();

    if (!query) {
      return NextResponse.json(
        { error: "Please enter your Order Number or Phone Number" },
        { status: 400 }
      );
    }

    const order = await Order.findOne({
      $or: [
        { orderNumber: { $regex: new RegExp(`^${query}$`, "i") } },
        { invoiceNumber: { $regex: new RegExp(`^${query}$`, "i") } },
        { customerPhone: { $regex: query } },
      ],
    })
      .sort({ createdAt: -1 })
      .lean();

    if (!order) {
      return NextResponse.json(
        { error: `No active order found matching "${query}". Please check your order confirmation details.` },
        { status: 404 }
      );
    }

    return NextResponse.json(order);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to retrieve order status" },
      { status: 500 }
    );
  }
}

