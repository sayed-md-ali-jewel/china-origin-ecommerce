import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { isStaffRole } from "@/lib/rbac";
import connectToDatabase from "@/lib/db";
import ProductType from "@/models/ProductType";

export async function PUT(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || !isStaffRole((session.user as any).role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    await connectToDatabase();

    const update: Record<string, any> = {};
    if (body.name !== undefined) {
      update.name = String(body.name).trim();
      if (!body.slug) {
        update.slug = update.name
          .toLowerCase()
          .replace(/[^a-z0-9-]+/g, "-")
          .replace(/^-|-$/g, "");
      }
    }
    if (body.slug !== undefined) {
      update.slug = String(body.slug)
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9-]+/g, "-")
        .replace(/^-|-$/g, "");
    }
    if (body.category !== undefined) {
      update.category = String(body.category || "all").trim().toLowerCase();
    }
    if (body.description !== undefined) {
      update.description = String(body.description || "").trim();
    }
    if (body.isActive !== undefined) {
      update.isActive = Boolean(body.isActive);
    }
    if (typeof body.order === "number") {
      update.order = body.order;
    }

    const productType = await ProductType.findByIdAndUpdate(
      params.id,
      { $set: update },
      { new: true }
    ).lean();

    if (!productType) {
      return NextResponse.json(
        { error: "Product type not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ productType });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to update product type" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || !isStaffRole((session.user as any).role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const deleted = await ProductType.findByIdAndDelete(params.id).lean();
    if (!deleted) {
      return NextResponse.json(
        { error: "Product type not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to delete product type" },
      { status: 500 }
    );
  }
}
