import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { canManageInventory } from "@/lib/rbac";
import connectToDatabase from "@/lib/db";
import OverviewTemplate from "@/models/OverviewTemplate";

async function requireStaff() {
  const session = await getServerSession(authOptions);
  const user = session?.user as any;
  if (!user || !canManageInventory(user.role)) {
    return null;
  }
  return user;
}

export async function GET() {
  const user = await requireStaff();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  await connectToDatabase();
  const templates = await OverviewTemplate.find()
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  return NextResponse.json({ templates });
}

export async function POST(req: Request) {
  const user = await requireStaff();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const body = await req.json();
  const title = String(body?.title || "").trim();
  const subCategory = String(body?.subCategory || "Apparel").trim();
  const content = String(body?.content || "").trim();

  if (!title || !content) {
    return NextResponse.json(
      { error: "Title and overview content are required" },
      { status: 400 }
    );
  }

  await connectToDatabase();
  const created = await OverviewTemplate.create({
    title,
    subCategory,
    content,
    createdByName: user.name || "Admin",
  });

  return NextResponse.json({ template: created.toObject() }, { status: 201 });
}

export async function DELETE(req: Request) {
  const user = await requireStaff();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Template id is required" }, { status: 400 });
  }

  await connectToDatabase();
  await OverviewTemplate.findByIdAndDelete(id);
  return NextResponse.json({ success: true });
}
