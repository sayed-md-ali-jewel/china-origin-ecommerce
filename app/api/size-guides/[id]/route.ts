import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import connectToDatabase from "@/lib/db";
import SizeGuide from "@/models/SizeGuide";

interface Params {
  params: { id: string };
}

export async function PUT(req: Request, { params }: Params) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any).role !== "admin") {
      return NextResponse.json({ error: "Admin authorization required" }, { status: 403 });
    }

    await connectToDatabase();
    const body = await req.json();
    const name = String(body.name || "").trim();
    const description = String(body.description || "").trim();
    const headers = Array.isArray(body.headers) ? body.headers.map(String) : [];
    const rows = Array.isArray(body.rows) ? body.rows : [];

    if (!name) {
      return NextResponse.json({ error: "Size guide name is required" }, { status: 400 });
    }

    const updated = await SizeGuide.findByIdAndUpdate(
      params.id,
      { name, description, headers, rows },
      { new: true }
    );

    if (!updated) {
      return NextResponse.json({ error: "Size guide not found" }, { status: 404 });
    }

    return NextResponse.json(updated);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to update size guide" },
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
    const deleted = await SizeGuide.findByIdAndDelete(params.id);
    if (!deleted) {
      return NextResponse.json({ error: "Size guide not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to delete size guide" },
      { status: 500 }
    );
  }
}
