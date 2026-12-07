import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import connectToDatabase from "@/lib/db";
import BulkRequest from "@/models/BulkRequest";
import Product from "@/models/Product";
import { CreateBulkRequestSchema } from "@/lib/validations/bulkRequest";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any).role !== "admin") {
      return NextResponse.json({ error: "Unauthorized access: Admin only" }, { status: 403 });
    }

    await connectToDatabase();
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const search = searchParams.get("search");
    const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
    const limit = Math.max(1, parseInt(searchParams.get("limit") || "15"));

    const query: any = {};
    if (status && status !== "all") {
      query.status = status;
    }
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { phone: { $regex: search, $options: "i" } },
        { company: { $regex: search, $options: "i" } },
      ];
    }

    const skip = (page - 1) * limit;

    const [requests, total] = await Promise.all([
      BulkRequest.find(query)
        .populate("product", "title slug images price basePrice")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      BulkRequest.countDocuments(query),
    ]);

    return NextResponse.json({
      requests,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to fetch bulk requests" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    await connectToDatabase();
    const body = await req.json();

    const parsed = CreateBulkRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { name, phone, company, product: productId, estimatedQty, message, logoFile } = parsed.data;

    const productDoc = await Product.findById(productId);
    if (!productDoc) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const bulkReq = await BulkRequest.create({
      name,
      phone,
      company: company || "",
      product: productDoc._id,
      estimatedQty,
      message: message || "",
      logoFile: logoFile || "",
      status: "new",
    });

    return NextResponse.json(
      {
        message: "Bulk request submitted successfully. Our commercial sales desk will contact you promptly.",
        request: bulkReq,
      },
      { status: 201 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to submit bulk request" },
      { status: 500 }
    );
  }
}

