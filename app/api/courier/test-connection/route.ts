import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { canManageInventory } from "@/lib/rbac";
import { steadfastService } from "@/lib/courier/providers/steadfast.service";
import { pathaoService } from "@/lib/courier/providers/pathao.service";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const actor = session?.user as any;
    if (!actor || !canManageInventory(actor.role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const { provider } = await req.json();
    if (provider === "steadfast") {
      const result = await steadfastService.testConnection();
      return NextResponse.json(result, { status: result.connected ? 200 : 400 });
    }
    if (provider === "pathao") {
      const result = await pathaoService.testConnection();
      return NextResponse.json(result, { status: result.connected ? 200 : 400 });
    }
    return NextResponse.json({ error: "Invalid provider" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json(
      { connected: false, message: error.message || "Connection test failed" },
      { status: 500 }
    );
  }
}
