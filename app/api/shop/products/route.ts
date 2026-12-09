import { NextRequest, NextResponse } from "next/server";
import connectToDatabase from "@/lib/db";
import Product from "@/models/Product";
import { buildCatalogQuery, CATALOG_PROJECTION } from "@/lib/catalogQuery";

export async function GET(req: NextRequest) {
  try {
    await connectToDatabase();
    const paramsObj: Record<string, string | undefined> = {};
    req.nextUrl.searchParams.forEach((value, key) => {
      paramsObj[key] = value;
    });

    const { query, sortObj } = buildCatalogQuery(paramsObj);
    const page = Math.max(1, parseInt(paramsObj.page || "1", 10));
    const limit = Math.min(48, Math.max(1, parseInt(paramsObj.limit || "12", 10)));
    const skip = (page - 1) * limit;

    const [products, total] = await Promise.all([
      Product.find(query)
        .select(CATALOG_PROJECTION)
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .lean(),
      Product.countDocuments(query),
    ]);

    return NextResponse.json({
      products,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error: any) {
    console.error("GET /api/shop/products error:", error);
    return NextResponse.json(
      { error: "Failed to load catalog products" },
      { status: 500 }
    );
  }
}
