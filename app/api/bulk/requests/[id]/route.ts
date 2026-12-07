import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import connectToDatabase from "@/lib/db";
import BulkRequest from "@/models/BulkRequest";
import { UpdateBulkRequestSchema } from "@/lib/validations/bulkRequest";

interface Params {
  params: { id: string };
}

export async function GET(req: Request, { params }: Params) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any).role !== "admin") {
      return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
    }

    await connectToDatabase();
    const request = await BulkRequest.findById(params.id)
      .populate("product")
      .lean();

    if (!request) {
      return NextResponse.json({ error: "Bulk request not found" }, { status: 404 });
    }

    return NextResponse.json(request);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to fetch bulk request" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request, { params }: Params) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any).role !== "admin") {
      return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
    }

    await connectToDatabase();
    const body = await req.json();

    const parsed = UpdateBulkRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const updated = await BulkRequest.findByIdAndUpdate(
      params.id,
      { $set: parsed.data },
      { new: true }
    ).populate("product", "title slug images price basePrice");

    if (!updated) {
      return NextResponse.json({ error: "Bulk request not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "Bulk request updated", request: updated });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to update bulk request" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request, { params }: Params) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any).role !== "admin") {
      return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
    }

    await connectToDatabase();
    const deleted = await BulkRequest.findByIdAndDelete(params.id);

    if (!deleted) {
      return NextResponse.json({ error: "Bulk request not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "Bulk request deleted successfully" });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to delete bulk request" },
      { status: 500 }
    );
  }
}

