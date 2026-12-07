import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { canManageAccounting } from "@/lib/rbac";
import connectToDatabase from "@/lib/db";
import User from "@/models/User";
import WholesaleLedger from "@/models/WholesaleLedger";
import AuditLog from "@/models/AuditLog";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || !canManageAccounting((session.user as any).role)) {
      return NextResponse.json({ error: "Admin or Manager authorization required" }, { status: 403 });
    }

    await connectToDatabase();
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");

    const query: any = {
      $or: [
        { accountType: "wholesale" },
        { wholesaleStatus: { $in: ["pending", "approved", "rejected"] } },
      ],
    };

    if (status) {
      query.wholesaleStatus = status;
    }

    const wholesaleUsers = await User.find(query)
      .select("-password")
      .sort({ updatedAt: -1 })
      .lean();

    return NextResponse.json({ wholesaleUsers });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to fetch wholesale accounts" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const actor = session?.user as any;
    if (!actor || !canManageAccounting(actor.role)) {
      return NextResponse.json(
        { error: "Admin or Manager authorization required" },
        { status: 403 }
      );
    }

    await connectToDatabase();
    const body = await req.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const phone = String(body.phone || "").trim();
    const businessName = String(body.businessName || "").trim();
    const taxId = String(body.taxId || "").trim();
    const customDiscount = Math.max(0, Math.min(80, Number(body.customDiscount) || 0));
    const openingBalance = Math.max(0, Number(body.openingBalance) || 0);

    if (!name || !email) {
      return NextResponse.json(
        { error: "Customer name and email are required" },
        { status: 400 }
      );
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return NextResponse.json(
        { error: "A user with this email already exists" },
        { status: 400 }
      );
    }

    const user = await User.create({
      name,
      email,
      phone,
      businessName: businessName || name,
      taxId,
      role: "user",
      accountType: "wholesale",
      wholesaleStatus: "approved",
      customDiscount,
    });

    if (openingBalance > 0) {
      await WholesaleLedger.create({
        customer: user._id,
        customerName: user.name,
        businessName: user.businessName || user.name,
        type: "opening_balance",
        debit: openingBalance,
        credit: 0,
        balanceAfter: openingBalance,
        paymentMethod: "other",
        reference: "Opening Balance",
        notes: "Initial previous due balance",
        paymentDate: new Date(),
        recordedBy: actor.id,
        recordedByName: actor.name || actor.email,
      });
    }

    await AuditLog.create({
      action: "CREATE_WHOLESALE_CUSTOMER",
      module: "wholesale",
      entityId: user._id.toString(),
      summary: `Added wholesale customer ${user.businessName || user.name} (${email})`,
      actorId: actor.id,
      actorName: actor.name || actor.email,
      actorRole: actor.role,
    });

    return NextResponse.json(user, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to create wholesale customer" },
      { status: 500 }
    );
  }
}

