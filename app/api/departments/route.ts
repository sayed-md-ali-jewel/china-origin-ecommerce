import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { isStaffRole } from "@/lib/rbac";
import connectToDatabase from "@/lib/db";
import Department, { ensureDefaultDepartments } from "@/models/Department";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    await connectToDatabase();
    await ensureDefaultDepartments();

    const { searchParams } = new URL(req.url);
    const activeOnly = searchParams.get("activeOnly") === "true";

    const query: Record<string, any> = {};
    if (activeOnly) query.isActive = true;

    const departments = await Department.find(query)
      .sort({ order: 1, createdAt: 1 })
      .lean();

    return NextResponse.json({ departments });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to load departments" },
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
    if (!body.name || !body.image) {
      return NextResponse.json(
        { error: "Department name and image are required" },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const slug = (body.slug || body.name)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9-]+/g, "-");

    const department = await Department.create({
      name: body.name.trim(),
      slug,
      href: body.href?.trim() || `/${slug}`,
      image: body.image.trim(),
      eyebrow: body.eyebrow?.trim() || "Collection",
      subCategories: Array.isArray(body.subCategories)
        ? body.subCategories.map((s: string) => s.trim()).filter(Boolean)
        : [],
      isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
      order: Number(body.order) || 0,
    });

    return NextResponse.json({ department }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to create department" },
      { status: 500 }
    );
  }
}
