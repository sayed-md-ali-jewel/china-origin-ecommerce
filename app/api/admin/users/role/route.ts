import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { canManageUsersAndRoles } from "@/lib/rbac";
import connectToDatabase from "@/lib/db";
import User from "@/models/User";
import AuditLog from "@/models/AuditLog";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || !canManageUsersAndRoles((session.user as any).role)) {
      return NextResponse.json({ error: "Admin permission required" }, { status: 403 });
    }

    await connectToDatabase();
    const staffAndUsers = await User.find({})
      .select("name email role accountType businessName wholesaleStatus createdAt")
      .sort({ role: 1, createdAt: -1 })
      .limit(100)
      .lean();

    const logs = await AuditLog.find({}).sort({ createdAt: -1 }).limit(50).lean();

    return NextResponse.json({ users: staffAndUsers, logs });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to fetch users" }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const actor = session?.user as any;
    if (!actor || !canManageUsersAndRoles(actor.role)) {
      return NextResponse.json({ error: "Admin permission required" }, { status: 403 });
    }

    await connectToDatabase();
    const { userId, role } = await req.json();
    if (!["user", "admin", "manager", "sales_staff"].includes(role)) {
      return NextResponse.json({ error: "Invalid role" }, { status: 400 });
    }

    const updated = await User.findByIdAndUpdate(
      userId,
      { role },
      { new: true }
    ).select("name email role");

    if (!updated) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    await AuditLog.create({
      action: "UPDATE_USER_ROLE",
      module: "users",
      entityId: userId,
      summary: `Changed role of ${updated.email} to ${role}`,
      actorId: actor.id,
      actorName: actor.name || actor.email,
      actorRole: actor.role,
    });

    return NextResponse.json(updated);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to update role" }, { status: 500 });
  }
}
