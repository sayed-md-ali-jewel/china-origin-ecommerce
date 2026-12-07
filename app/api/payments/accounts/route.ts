import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { isStaffRole } from "@/lib/rbac";
import connectToDatabase from "@/lib/db";
import SiteSettings from "@/models/SiteSettings";
import {
  DEFAULT_MANUAL_PAYMENT_ACCOUNTS,
  normalizeManualPaymentAccounts,
} from "@/lib/paymentAccounts";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await connectToDatabase();
    const doc: any = await SiteSettings.findOne({ key: "global" })
      .select("paymentAccounts")
      .lean();
    const accounts = normalizeManualPaymentAccounts(doc?.paymentAccounts);
    return NextResponse.json(accounts, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch (error: any) {
    console.error("GET /api/payments/accounts error:", error);
    return NextResponse.json(DEFAULT_MANUAL_PAYMENT_ACCOUNTS, { status: 200 });
  }
}

export async function PUT(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || !isStaffRole((session.user as any).role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const paymentAccounts = normalizeManualPaymentAccounts(body);

    await connectToDatabase();
    const updated: any = await SiteSettings.findOneAndUpdate(
      { key: "global" },
      { $set: { key: "global", paymentAccounts } },
      { upsert: true, new: true, strict: false }
    )
      .select("paymentAccounts")
      .lean();

    return NextResponse.json(normalizeManualPaymentAccounts(updated?.paymentAccounts));
  } catch (error: any) {
    console.error("PUT /api/payments/accounts error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to update payment accounts" },
      { status: 500 }
    );
  }
}
