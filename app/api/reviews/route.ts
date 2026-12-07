import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import connectToDatabase from "@/lib/db";
import Review from "@/models/Review";
import Product from "@/models/Product";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const productId = searchParams.get("productId");

    if (!productId) {
      return NextResponse.json({ error: "productId parameter is required" }, { status: 400 });
    }

    await connectToDatabase();
    const reviews = await Review.find({ product: productId })
      .populate("user", "name")
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({ reviews });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to fetch reviews" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "You must be logged in to leave a review" }, { status: 401 });
    }

    const body = await req.json();
    const { productId, rating, comment } = body;

    if (!productId || !rating || !comment) {
      return NextResponse.json({ error: "Product, rating, and comment are required" }, { status: 400 });
    }

    await connectToDatabase();
    const userId = (session.user as any).id;

    // Check if user already reviewed
    const existing = await Review.findOne({ user: userId, product: productId });
    if (existing) {
      return NextResponse.json({ error: "You have already reviewed this product" }, { status: 400 });
    }

    const review = await Review.create({
      user: userId,
      product: productId,
      rating: Math.min(5, Math.max(1, Number(rating))),
      comment,
    });

    // Update product ratingAvg and ratingCount
    const allReviews = await Review.find({ product: productId });
    const count = allReviews.length;
    const avg = allReviews.reduce((acc, r) => acc + r.rating, 0) / count;

    await Product.findByIdAndUpdate(productId, {
      ratingCount: count,
      ratingAvg: Math.round(avg * 10) / 10,
    });

    return NextResponse.json({ message: "Review submitted successfully", review }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to post review" },
      { status: 500 }
    );
  }
}

