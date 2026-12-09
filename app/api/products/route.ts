import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import connectToDatabase from "@/lib/db";
import Product from "@/models/Product";
import { slugify } from "@/lib/utils";
import { CreateProductInputSchema } from "@/lib/validations/product";
import { persistDataUriImagesInProductPayload } from "@/lib/cloudinary";

export async function GET(req: Request) {
  try {
    await connectToDatabase();
    const { searchParams } = new URL(req.url);

    const category = searchParams.get("category");
    const subCategory = searchParams.get("subCategory");
    const size = searchParams.get("size");
    const color = searchParams.get("color");
    const brand = searchParams.get("brand");
    const minPrice = searchParams.get("minPrice");
    const maxPrice = searchParams.get("maxPrice");
    const rating = searchParams.get("rating");
    const isBulkAvailable = searchParams.get("isBulkAvailable");
    const isFeatured = searchParams.get("isFeatured");
    const isNewArrival = searchParams.get("isNewArrival");
    const search = searchParams.get("search");
    const sort = searchParams.get("sort") || "newest";
    const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
    const limit = Math.max(1, parseInt(searchParams.get("limit") || "12"));

    const query: any = {};

    if (category) {
      query.category = category.toLowerCase();
    }
    if (subCategory) {
      query.subCategory = { $regex: new RegExp(`^${subCategory}$`, "i") };
    }
    if (size) {
      query.sizes = size;
    }
    if (color) {
      query.colors = { $regex: new RegExp(color, "i") };
    }
    if (brand) {
      query.brand = { $regex: new RegExp(brand, "i") };
    }
    if (isBulkAvailable === "true") {
      query.isBulkAvailable = true;
    }
    if (isFeatured === "true") {
      query.isFeatured = true;
    }
    if (isNewArrival === "true") {
      query.isNewArrival = true;
    }
    if (rating) {
      query.ratingAvg = { $gte: parseFloat(rating) };
    }

    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = parseFloat(minPrice);
      if (maxPrice) query.price.$lte = parseFloat(maxPrice);
    }

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
        { subCategory: { $regex: search, $options: "i" } },
        { brand: { $regex: search, $options: "i" } },
        { tags: { $in: [new RegExp(search, "i")] } },
      ];
    }

    // Sort mapping
    let sortObj: any = { createdAt: -1 };
    if (sort === "price-asc") sortObj = { price: 1 };
    if (sort === "price-desc") sortObj = { price: -1 };
    if (sort === "rating") sortObj = { ratingAvg: -1 };
    if (sort === "popularity") sortObj = { ratingCount: -1 };
    if (sort === "newest") sortObj = { createdAt: -1 };

    const skip = (page - 1) * limit;

    const [products, total] = await Promise.all([
      Product.find(query).sort(sortObj).skip(skip).limit(limit).lean(),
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
    console.error("Fetch products error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to retrieve products" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any).role !== "admin") {
      return NextResponse.json({ error: "Unauthorized access: Admin only" }, { status: 403 });
    }

    await connectToDatabase();
    const rawData = await req.json();

    const parsed = CreateProductInputSchema.safeParse(rawData);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = await persistDataUriImagesInProductPayload({ ...parsed.data });

    const baseSlug = slugify(data.title);
    let uniqueSlug = baseSlug;
    let counter = 1;
    while (await Product.findOne({ slug: uniqueSlug })) {
      uniqueSlug = `${baseSlug}-${counter}`;
      counter++;
    }

    const basePrice = data.basePrice ?? data.price;
    const salePrice = data.salePrice !== undefined ? data.salePrice : (data.discountPrice && data.discountPrice > 0 ? data.discountPrice : null);

    const newProduct = await Product.create({
      ...data,
      slug: uniqueSlug,
      basePrice,
      salePrice,
      price: basePrice,
      discountPrice: salePrice || 0,
      tags: Array.isArray(data.tags) ? data.tags : (data.tags || "").split(",").map((t: string) => t.trim()).filter(Boolean),
    });

    return NextResponse.json(newProduct.toObject(), { status: 201 });
  } catch (error: any) {
    console.error("[POST /api/products]", error);
    return NextResponse.json(
      { error: error.message || "Failed to create product" },
      { status: 500 }
    );
  }
}

