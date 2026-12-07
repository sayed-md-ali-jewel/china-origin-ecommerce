import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { isStaffRole } from "@/lib/rbac";
import connectToDatabase from "@/lib/db";
import SiteSettings from "@/models/SiteSettings";
import {
  DEFAULT_SHIPPING_CONFIG,
  normalizeShippingConfig,
} from "@/lib/shipping";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await connectToDatabase();
    const doc: any = await SiteSettings.findOne({ key: "global" })
      .select("shipping")
      .lean();
    const shipping = normalizeShippingConfig(doc?.shipping);
    return NextResponse.json(shipping, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch (error: any) {
    console.error("GET /api/shipping-settings error:", error);
    return NextResponse.json(DEFAULT_SHIPPING_CONFIG, { status: 200 });
  }
}

export async function PUT(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || !isStaffRole((session.user as any).role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const shipping = normalizeShippingConfig(body);

    await connectToDatabase();
    const updated: any = await SiteSettings.findOneAndUpdate(
      { key: "global" },
      { $set: { key: "global", shipping } },
      { upsert: true, new: true, strict: false }
    )
      .select("shipping")
      .lean();

    return NextResponse.json(normalizeShippingConfig(updated?.shipping));
  } catch (error: any) {
    console.error("PUT /api/shipping-settings error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to update shipping settings" },
      { status: 500 }
    );
  }
}
