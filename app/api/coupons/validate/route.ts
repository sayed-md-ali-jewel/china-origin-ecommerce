import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/db";
import Coupon from "@/models/Coupon";

export async function POST(req: Request) {
  try {
    const { code, subtotal } = await req.json();

    if (!code) {
      return NextResponse.json({ error: "Coupon code is required" }, { status: 400 });
    }

    await connectToDatabase();
    const coupon = await Coupon.findOne({
      code: code.trim().toUpperCase(),
      isActive: true,
    });

    if (!coupon) {
      return NextResponse.json({ error: "Invalid or expired promotional coupon code." }, { status: 404 });
    }

    if (new Date(coupon.expiry) < new Date()) {
      return NextResponse.json({ error: "This promo coupon has expired." }, { status: 400 });
    }

    if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) {
      return NextResponse.json({ error: "This promo coupon usage limit has been reached." }, { status: 400 });
    }

    const orderSubtotal = Number(subtotal) || 0;
    if (coupon.minPurchase && orderSubtotal < coupon.minPurchase) {
      return NextResponse.json(
        { error: `This coupon requires a minimum subtotal of $${coupon.minPurchase}.` },
        { status: 400 }
      );
    }

    let discountAmount = 0;
    if (coupon.discountType === "percentage") {
      discountAmount = Math.round(((orderSubtotal * coupon.value) / 100) * 100) / 100;
    } else {
      discountAmount = Math.min(coupon.value, orderSubtotal);
    }

    return NextResponse.json({
      valid: true,
      code: coupon.code,
      discountType: coupon.discountType,
      value: coupon.value,
      discountAmount,
      finalSubtotal: Math.max(0, orderSubtotal - discountAmount),
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to validate coupon" },
      { status: 500 }
    );
  }
}

