import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { canManageAccounting } from "@/lib/rbac";
import connectToDatabase from "@/lib/db";
import User from "@/models/User";
import Order from "@/models/Order";
import WholesaleLedger from "@/models/WholesaleLedger";
import AuditLog from "@/models/AuditLog";
import { sendEmail } from "@/lib/email";
import { BRAND } from "@/lib/constants";

interface Params {
  params: { id: string };
}

export async function PATCH(req: Request, { params }: Params) {
  try {
    const session = await getServerSession(authOptions);
    const actor = session?.user as any;
    if (!actor || !canManageAccounting(actor.role)) {
      return NextResponse.json({ error: "Admin or Manager authorization required" }, { status: 403 });
    }

    await connectToDatabase();
    const { id } = params;
    const body = await req.json();
    const {
      name,
      email,
      phone,
      businessName,
      taxId,
      wholesaleStatus,
      customDiscount,
      role,
    } = body;

    const user = await User.findById(id);
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (name !== undefined && String(name).trim()) user.name = String(name).trim();
    if (email !== undefined && String(email).trim()) {
      user.email = String(email).trim().toLowerCase();
    }
    if (phone !== undefined) user.phone = String(phone).trim();
    if (businessName !== undefined) user.businessName = String(businessName).trim();
    if (taxId !== undefined) user.taxId = String(taxId).trim();

    if (wholesaleStatus) {
      user.wholesaleStatus = wholesaleStatus;
      if (wholesaleStatus === "approved") {
        user.accountType = "wholesale";
      }
    }

    if (customDiscount !== undefined) {
      user.customDiscount = Math.max(0, Math.min(80, Number(customDiscount)));
    }

    if (role && ["user", "admin", "manager", "sales_staff"].includes(role)) {
      user.role = role;
    }

    await user.save();

    await AuditLog.create({
      action: "UPDATE_WHOLESALE_CUSTOMER",
      module: "wholesale",
      entityId: user._id.toString(),
      summary: `Updated wholesale customer ${user.businessName || user.name}`,
      actorId: actor.id,
      actorName: actor.name || actor.email,
      actorRole: actor.role,
    });

    // Notify user of approval status
    if (wholesaleStatus === "approved") {
      sendEmail({
        to: user.email,
        subject: `Your B2B Wholesale Account is Approved! - ${BRAND.name}`,
        html: `
          <div style="font-family: Arial, sans-serif; padding: 24px; max-width: 600px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 8px;">
            <h2 style="color: #121212;">Welcome to ${BRAND.name} Wholesale Program</h2>
            <p>Dear ${user.name},</p>
            <p>Congratulations! Your corporate wholesale account application for <strong>${user.businessName || "your business"}</strong> has been approved.</p>
            <p>Your account now automatically displays wholesale rates across the site${user.customDiscount ? ` with an exclusive ${user.customDiscount}% commercial discount` : ""}.</p>
            <p>You can also use our high-speed Bulk Order matrix to place direct production orders with advance deposits.</p>
            <a href="${process.env.NEXTAUTH_URL || "http://localhost:3000"}/bulk-order" style="display: inline-block; background-color: #121212; color: #fff; padding: 12px 24px; text-decoration: none; border-radius: 4px; margin-top: 16px;">Go to Bulk Order Portal</a>
            <hr style="border: none; border-top: 1px solid #eee; margin: 24px 0;" />
            <p style="font-size: 12px; color: #888;">${BRAND.name} B2B Wholesale</p>
          </div>
        `,
      }).catch(console.error);
    }

    return NextResponse.json({
      message: "User account updated successfully",
      user: {
        _id: user._id,
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        businessName: user.businessName,
        taxId: user.taxId,
        accountType: user.accountType,
        wholesaleStatus: user.wholesaleStatus,
        customDiscount: user.customDiscount,
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to update user" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request, { params }: Params) {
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
    const user = await User.findById(params.id);
    if (!user) {
      return NextResponse.json({ error: "Wholesale customer not found" }, { status: 404 });
    }

    // Strict Due Guard: Check ledger balance & historical bulk orders
    const ledgerEntries = await WholesaleLedger.find({ customer: user._id }).lean();
    let currentDue = 0;

    if (ledgerEntries.length > 0) {
      currentDue = ledgerEntries.reduce(
        (sum: number, e: any) => sum + (e.debit || 0) - (e.credit || 0),
        0
      );
    } else {
      const bulkOrders = await Order.find({
        user: user._id,
        orderType: "bulk",
        orderStatus: { $ne: "cancelled" },
      }).lean();
      bulkOrders.forEach((o: any) => {
        const paid = o.advancePaid || (o.paymentStatus === "paid" ? o.totalPrice : 0);
        currentDue += Math.max(0, (o.totalPrice || 0) - paid);
      });
    }

    if (currentDue > 0.01) {
      return NextResponse.json(
        {
          error: `Cannot delete ${user.businessName || user.name}: customer has an outstanding due balance of ৳${currentDue.toFixed(2)}. Clear all dues first.`,
        },
        { status: 400 }
      );
    }

    await User.findByIdAndDelete(user._id);

    await AuditLog.create({
      action: "DELETE_WHOLESALE_CUSTOMER",
      module: "wholesale",
      entityId: user._id.toString(),
      summary: `Deleted wholesale customer ${user.businessName || user.name} (${user.email})`,
      actorId: actor.id,
      actorName: actor.name || actor.email,
      actorRole: actor.role,
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to delete wholesale customer" },
      { status: 500 }
    );
  }
}

