import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { isStaffRole } from "@/lib/rbac";
import connectToDatabase from "@/lib/db";
import Banner from "@/models/Banner";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    await connectToDatabase();
    const { searchParams } = new URL(req.url);
    const activeOnly = searchParams.get("activeOnly") === "true";
    const position = searchParams.get("position");

    const query: Record<string, any> = {};
    if (activeOnly) query.isActive = true;
    if (position) query.position = position;

    const banners = await Banner.find(query)
      .sort({ order: 1, createdAt: -1 })
      .lean();

    return NextResponse.json({ banners });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to load banners" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || !isStaffRole((session.user as any).role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const position = body.position || "hero";
    if (!body.title || !body.link || (!body.image && position !== "mid" && position !== "sidebar")) {
      return NextResponse.json(
        { error: "Title, destination link, and image are required" },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const banner = await Banner.create({
      image: body.image || "",
      title: body.title,
      subtitle: body.subtitle || "",
      badgeText: body.badgeText || "",
      promoCode: body.promoCode || "",
      ctaLabel: body.ctaLabel || "",
      secondaryCtaLabel: body.secondaryCtaLabel || "",
      secondaryCtaLink: body.secondaryCtaLink || "",
      features: Array.isArray(body.features) ? body.features : [],
      rfqTitle: body.rfqTitle || "",
      rfqDescription: body.rfqDescription || "",
      rfqStats: Array.isArray(body.rfqStats) ? body.rfqStats : [],
      rfqCtaLabel: body.rfqCtaLabel || "",
      rfqCtaLink: body.rfqCtaLink || "",
      link: body.link,
      position,
      isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
      order: Number(body.order) || 0,
    });

    revalidatePath("/");

    return NextResponse.json({ banner }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to create banner" },
      { status: 500 }
    );
  }
}
