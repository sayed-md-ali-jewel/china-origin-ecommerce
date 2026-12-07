import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth/next";
import mongoose from "mongoose";
import { authOptions } from "@/lib/auth";
import { isStaffRole } from "@/lib/rbac";
import connectToDatabase from "@/lib/db";
import Banner from "@/models/Banner";

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || !isStaffRole((session.user as any).role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!mongoose.Types.ObjectId.isValid(params.id)) {
      return NextResponse.json({ error: "Invalid banner ID" }, { status: 400 });
    }

    const body = await req.json();
    await connectToDatabase();

    const updated = await Banner.findByIdAndUpdate(
      params.id,
      { $set: body },
      { new: true, strict: false }
    ).lean();

    if (!updated) {
      return NextResponse.json({ error: "Banner not found" }, { status: 404 });
    }

    revalidatePath("/");

    return NextResponse.json({ banner: updated });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to update banner" },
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

    if (!mongoose.Types.ObjectId.isValid(params.id)) {
      return NextResponse.json({ error: "Invalid banner ID" }, { status: 400 });
    }

    await connectToDatabase();
    const deleted = await Banner.findByIdAndDelete(params.id);

    if (!deleted) {
      return NextResponse.json({ error: "Banner not found" }, { status: 404 });
    }

    revalidatePath("/");

    return NextResponse.json({ message: "Banner deleted" });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to delete banner" },
      { status: 500 }
    );
  }
}
