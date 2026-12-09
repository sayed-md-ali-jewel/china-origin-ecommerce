import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { isStaffRole } from "@/lib/rbac";
import connectToDatabase from "@/lib/db";
import Department, { ensureDefaultDepartments } from "@/models/Department";

export const dynamic = "force-dynamic";

const DEPT_CACHE_TTL_MS = 60_000;
const g = globalThis as typeof globalThis & {
  __departmentsCache?: Record<string, { data: any; expiresAt: number }>;
  __departmentsEnsured?: boolean;
};

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const activeOnly = searchParams.get("activeOnly") === "true";
    const cacheKey = activeOnly ? "active" : "all";

    const cached = g.__departmentsCache?.[cacheKey];
    if (cached && cached.expiresAt > Date.now()) {
      return NextResponse.json(cached.data, {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        },
      });
    }

    await connectToDatabase();
    if (!g.__departmentsEnsured) {
      await ensureDefaultDepartments();
      g.__departmentsEnsured = true;
    }

    const query: Record<string, any> = {};
    if (activeOnly) query.isActive = true;

    const departments = await Department.find(query)
      .sort({ order: 1, createdAt: 1 })
      .lean();

    const payload = { departments };
    g.__departmentsCache = {
      ...(g.__departmentsCache || {}),
      [cacheKey]: { data: payload, expiresAt: Date.now() + DEPT_CACHE_TTL_MS },
    };

    return NextResponse.json(payload, {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    });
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

    g.__departmentsCache = undefined;
    return NextResponse.json({ department }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to create department" },
      { status: 500 }
    );
  }
}
