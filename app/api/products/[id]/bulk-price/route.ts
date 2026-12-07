import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import mongoose from "mongoose";
import { authOptions } from "@/lib/auth";
import connectToDatabase from "@/lib/db";
import Product from "@/models/Product";
import User from "@/models/User";
import { calculateProductPrice } from "@/lib/pricing";

interface Params {
  params: { id: string };
}

export async function GET(req: Request, { params }: Params) {
  try {
    const { searchParams } = new URL(req.url);
    const qty = parseInt(searchParams.get("qty") || "1", 10);

    if (isNaN(qty) || qty < 1) {
      return NextResponse.json({ error: "Invalid quantity provided" }, { status: 400 });
    }

    await connectToDatabase();
    const { id } = params;

    let product = null;
    if (mongoose.Types.ObjectId.isValid(id)) {
      product = await Product.findById(id).lean();
    }
    if (!product) {
      product = await Product.findOne({ slug: id }).lean();
    }

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    // Check optional authenticated user to apply wholesale discounts
    let currentUser = null;
    const session = await getServerSession(authOptions);
    if (session?.user && (session.user as any).id) {
      currentUser = await User.findById((session.user as any).id).lean();
    }

    const priceResult = calculateProductPrice(product, qty, currentUser);

    return NextResponse.json({
      productId: product._id,
      title: product.title,
      requestedQuantity: qty,
      ...priceResult,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to calculate bulk price" },
      { status: 500 }
    );
  }
}

