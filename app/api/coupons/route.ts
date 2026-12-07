import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import connectToDatabase from "@/lib/db";
import Coupon from "@/models/Coupon";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any).role !== "admin") {
      return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
    }

    await connectToDatabase();
    const coupons = await Coupon.find({}).sort({ createdAt: -1 }).lean();
    return NextResponse.json({ coupons });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to fetch coupons" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any).role !== "admin") {
      return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
    }

    await connectToDatabase();
    const body = await req.json();

    const { code, discountType, value, minPurchase, expiry, usageLimit } = body;

    if (!code || !discountType || value === undefined || !expiry) {
      return NextResponse.json({ error: "Code, discount type, value, and expiry are required" }, { status: 400 });
    }

    const existing = await Coupon.findOne({ code: code.toUpperCase().trim() });
    if (existing) {
      return NextResponse.json({ error: "A coupon with this code already exists" }, { status: 409 });
    }

    const coupon = await Coupon.create({
      code: code.toUpperCase().trim(),
      discountType,
      value: Number(value),
      minPurchase: Number(minPurchase) || 0,
      expiry: new Date(expiry),
      usageLimit: Number(usageLimit) || 100,
      isActive: true,
    });

    return NextResponse.json(coupon, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to create coupon" },
      { status: 500 }
    );
  }
}

