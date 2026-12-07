import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/db";
import User from "@/models/User";
import Product from "@/models/Product";
import Review from "@/models/Review";
import BulkQuote from "@/models/BulkQuote";
import BulkRequest from "@/models/BulkRequest";
import Coupon from "@/models/Coupon";
import Order from "@/models/Order";

export async function GET(req: Request) {
  try {
    await connectToDatabase();

    const [
      usersCount,
      productsCount,
      reviewsCount,
      bulkRequestsCount,
      bulkQuotesCount,
      couponsCount,
      ordersCount,
    ] = await Promise.all([
      User.countDocuments(),
      Product.countDocuments(),
      Review.countDocuments(),
      BulkRequest.countDocuments(),
      BulkQuote.countDocuments(),
      Coupon.countDocuments(),
      Order.countDocuments(),
    ]);

    return NextResponse.json({
      status: "ready",
      message: "Database seed and dummy records are actively populated.",
      counts: {
        users: usersCount,
        products: productsCount,
        reviews: reviewsCount,
        bulkRequests: bulkRequestsCount,
        bulkQuotes: bulkQuotesCount,
        coupons: couponsCount,
        orders: ordersCount,
      },
      sampleAccounts: {
        admin: { email: "admin@auraapparel.com", role: "admin" },
        wholesalePartner: { email: "wholesale@acmebrand.com", role: "wholesale (20% discount)" },
        retailBuyerUS: { email: "buyer@example.com", role: "retail" },
        retailBuyerBD: { email: "tanvir@dhakaretail.com", role: "retail" },
        pendingWholesale: { email: "corporate@bexiwear.com", role: "pending wholesale approval" },
      },
      coupons: ["WELCOME10", "LUXE15", "BULK20", "EID50"],
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

