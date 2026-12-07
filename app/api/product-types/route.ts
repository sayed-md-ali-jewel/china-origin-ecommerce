import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { isStaffRole } from "@/lib/rbac";
import connectToDatabase from "@/lib/db";
import ProductType, { ensureDefaultProductTypes } from "@/models/ProductType";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    await connectToDatabase();
    await ensureDefaultProductTypes();

    const { searchParams } = new URL(req.url);
    const activeOnly = searchParams.get("activeOnly") === "true";
    const category = searchParams.get("category")?.trim().toLowerCase();

    const query: Record<string, any> = {};
    if (activeOnly) query.isActive = true;
    if (category && category !== "all") {
      query.$or = [{ category: "all" }, { category }];
    }

    const productTypes = await ProductType.find(query)
      .sort({ order: 1, name: 1 })
      .lean();

    return NextResponse.json(
      { productTypes },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to load product types" },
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
    const name = String(body.name || "").trim();
    if (!name) {
      return NextResponse.json(
        { error: "Product type name is required" },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const slug = (body.slug || name)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-|-$/g, "");

    const existing = await ProductType.findOne({
      $or: [{ slug }, { name: { $regex: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") } }],
    }).lean();
    if (existing) {
      return NextResponse.json(
        { error: "A product type with this name already exists" },
        { status: 409 }
      );
    }

    const count = await ProductType.countDocuments();
    const productType = await ProductType.create({
      name,
      slug,
      category: String(body.category || "all").trim().toLowerCase() || "all",
      description: String(body.description || "").trim(),
      isActive: body.isActive !== false,
      order: typeof body.order === "number" ? body.order : count + 1,
    });

    return NextResponse.json({ productType }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to create product type" },
      { status: 500 }
    );
  }
}
