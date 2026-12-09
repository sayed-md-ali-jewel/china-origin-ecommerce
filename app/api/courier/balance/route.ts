import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { isStaffRole } from "@/lib/rbac";
import { steadfastService } from "@/lib/courier/providers/steadfast.service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || !isStaffRole((session.user as any).role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const balance = await steadfastService.getBalance();
    return NextResponse.json({
      steadfast: { supported: true, currentBalance: balance.currentBalance },
      pathao: {
        supported: false,
        message: "Pathao Aladdin API does not expose a merchant balance endpoint.",
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to fetch courier balance" },
      { status: 500 }
    );
  }
}
