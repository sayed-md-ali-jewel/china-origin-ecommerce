import { NextRequest, NextResponse } from "next/server";
import connectToDatabase from "@/lib/db";
import Product from "@/models/Product";
import Banner from "@/models/Banner";
import Department, { ensureDefaultDepartments } from "@/models/Department";
import { CATEGORIES } from "@/lib/constants";

const PRODUCT_PROJECTION =
  "title slug brand category subCategory price discountPrice basePrice salePrice images sizes colors variants bulkTiers isNewArrival isFeatured isBulkAvailable moq bulkPricing ratingAvg ratingCount media";

export async function GET(req: NextRequest) {
  const section = req.nextUrl.searchParams.get("section");

  if (!section) {
    return NextResponse.json({ error: "Missing section parameter" }, { status: 400 });
  }

  try {
    await connectToDatabase();

    switch (section) {
      case "departments": {
        await ensureDefaultDepartments();
        const activeDepartments = await Department.find({ isActive: true })
          .sort({ order: 1, createdAt: 1 })
          .lean();
        return NextResponse.json({
          departments:
            activeDepartments.length > 0
              ? activeDepartments
              : CATEGORIES.map((c) => ({
                  ...c,
                  href: `/${c.slug}`,
                  eyebrow: "Collection",
                })),
        });
      }

      case "featured": {
        const featured = await Product.find({
          isFeatured: true,
          isActive: { $ne: false },
        })
          .select(PRODUCT_PROJECTION)
          .limit(10)
          .lean();
        return NextResponse.json({ products: featured });
      }

      case "newArrivals": {
        const [featuredIdsDocs, rawNew] = await Promise.all([
          Product.find({ isFeatured: true, isActive: { $ne: false } })
            .select("_id")
            .limit(10)
            .lean(),
          Product.find({ isNewArrival: true, isActive: { $ne: false } })
            .select(PRODUCT_PROJECTION)
            .sort({ createdAt: -1 })
            .limit(15)
            .lean(),
        ]);

        const featuredIds = new Set(featuredIdsDocs.map((p: any) => String(p._id)));
        const dedupedNew = rawNew.filter((p: any) => !featuredIds.has(String(p._id)));
        const products = (dedupedNew.length >= 5 ? dedupedNew : rawNew).slice(0, 10);
        return NextResponse.json({ products });
      }

      case "midBanner": {
        const midBanners = await Banner.find({ isActive: true, position: "mid" })
          .sort({ order: 1, createdAt: -1 })
          .limit(1)
          .lean();
        return NextResponse.json({ banner: midBanners[0] || null });
      }

      case "wholesale": {
        const wholesaleBanners = await Banner.find({
          isActive: true,
          position: "sidebar",
        })
          .sort({ order: 1, createdAt: -1 })
          .limit(1)
          .lean();
        return NextResponse.json({ banner: wholesaleBanners[0] || null });
      }

      case "bulkProducts": {
        const bulkProducts = await Product.find({
          isBulkAvailable: true,
          isActive: { $ne: false },
        })
          .select(PRODUCT_PROJECTION)
          .limit(5)
          .lean();
        return NextResponse.json({ products: bulkProducts });
      }

      default:
        return NextResponse.json({ error: "Unknown section" }, { status: 400 });
    }
  } catch (error: any) {
    console.error(`Home section "${section}" fetch error:`, error);
    return NextResponse.json(
      { error: "Failed to load home section" },
      { status: 500 }
    );
  }
}
