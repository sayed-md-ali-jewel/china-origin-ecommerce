import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { isStaffRole } from "@/lib/rbac";
import { syncPendingShipments } from "@/lib/courier/courier.factory";

export async function POST(req: Request) {
  try {
    const cronSecret = process.env.COURIER_SYNC_CRON_SECRET;
    const authHeader = req.headers.get("authorization") || "";
    const isCronAuthorized = Boolean(
      cronSecret && authHeader === `Bearer ${cronSecret}`
    );

    if (!isCronAuthorized) {
      const session = await getServerSession(authOptions);
      if (!session?.user || !isStaffRole((session.user as any).role)) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
      }
    }

    const body = await req.json().catch(() => ({}));
    const limit = Math.min(100, Math.max(1, Number(body?.limit || 50)));
    const result = await syncPendingShipments(limit);

    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Status synchronization failed" },
      { status: 500 }
    );
  }
}
