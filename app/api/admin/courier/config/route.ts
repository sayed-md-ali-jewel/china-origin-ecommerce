import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { canManageInventory, isStaffRole } from "@/lib/rbac";
import AuditLog from "@/models/AuditLog";
import {
  getMaskedCourierConfigs,
  saveProviderConfig,
} from "@/lib/courier/config.service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || !isStaffRole((session.user as any).role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }
    const configs = await getMaskedCourierConfigs();
    return NextResponse.json(configs);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to load courier config" },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const actor = session?.user as any;
    if (!actor || !canManageInventory(actor.role)) {
      return NextResponse.json(
        { error: "Admin or Manager permission required" },
        { status: 403 }
      );
    }

    const body = await req.json();

    if (body.steadfast) {
      await saveProviderConfig("steadfast", {
        isActive: Boolean(body.steadfast.enabled ?? body.steadfast.isActive),
        apiUrl: body.steadfast.baseUrl || body.steadfast.apiUrl,
        autoBooking: body.steadfast.autoBooking,
        autoStatusSync: body.steadfast.autoStatusSync,
        credentials: {
          apiKey: body.steadfast.apiKey,
          secretKey: body.steadfast.secretKey,
        },
      });
    }

    if (body.pathao) {
      await saveProviderConfig("pathao", {
        isActive: Boolean(body.pathao.enabled ?? body.pathao.isActive),
        sandbox: body.pathao.sandbox,
        apiUrl: body.pathao.baseUrl || body.pathao.apiUrl,
        storeId: body.pathao.storeId,
        autoBooking: body.pathao.autoBooking,
        autoStatusSync: body.pathao.autoStatusSync,
        credentials: {
          clientId: body.pathao.clientId,
          clientSecret: body.pathao.clientSecret,
          username: body.pathao.username,
          password: body.pathao.password,
        },
      });
    }

    await AuditLog.create({
      action: "UPDATE_COURIER_CONFIG",
      module: "system",
      entityId: "courier-config",
      summary: "Updated Steadfast / Pathao encrypted courier credentials",
      actorId: actor.id,
      actorName: actor.name || actor.email,
      actorRole: actor.role,
    });

    const configs = await getMaskedCourierConfigs();
    return NextResponse.json({ success: true, configs });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to update courier config" },
      { status: 500 }
    );
  }
}
