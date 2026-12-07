import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { canManageInventory, isStaffRole } from "@/lib/rbac";
import connectToDatabase from "@/lib/db";
import CourierConfig from "@/models/CourierConfig";
import AuditLog from "@/models/AuditLog";

function maskSecret(val?: string) {
  if (!val) return "";
  if (val.length <= 6) return "••••••";
  return `${val.slice(0, 3)}••••••${val.slice(-3)}`;
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || !isStaffRole((session.user as any).role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    await connectToDatabase();
    const doc = await CourierConfig.findOne({}).lean();

    return NextResponse.json({
      steadfast: {
        enabled: doc?.steadfast?.enabled || false,
        apiKey: doc?.steadfast?.apiKey || "",
        secretKeyMasked: maskSecret(doc?.steadfast?.secretKey),
        hasSecret: Boolean(doc?.steadfast?.secretKey),
        baseUrl: doc?.steadfast?.baseUrl || "https://portal.packzy.com/api/v1",
      },
      pathao: {
        enabled: doc?.pathao?.enabled || false,
        sandbox: doc?.pathao?.sandbox ?? true,
        clientId: doc?.pathao?.clientId || "",
        clientSecretMasked: maskSecret(doc?.pathao?.clientSecret),
        hasSecret: Boolean(doc?.pathao?.clientSecret),
        username: doc?.pathao?.username || "",
        hasPassword: Boolean(doc?.pathao?.password),
        storeId: doc?.pathao?.storeId || "",
      },
    });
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

    await connectToDatabase();
    const body = await req.json();

    let doc = await CourierConfig.findOne({});
    if (!doc) {
      doc = new CourierConfig({});
    }

    if (body.steadfast) {
      doc.steadfast.enabled = Boolean(body.steadfast.enabled);
      if (body.steadfast.apiKey !== undefined) doc.steadfast.apiKey = body.steadfast.apiKey;
      if (body.steadfast.secretKey) doc.steadfast.secretKey = body.steadfast.secretKey;
      if (body.steadfast.baseUrl) doc.steadfast.baseUrl = body.steadfast.baseUrl;
    }

    if (body.pathao) {
      doc.pathao.enabled = Boolean(body.pathao.enabled);
      if (body.pathao.sandbox !== undefined) doc.pathao.sandbox = Boolean(body.pathao.sandbox);
      if (body.pathao.clientId !== undefined) doc.pathao.clientId = body.pathao.clientId;
      if (body.pathao.clientSecret) doc.pathao.clientSecret = body.pathao.clientSecret;
      if (body.pathao.username !== undefined) doc.pathao.username = body.pathao.username;
      if (body.pathao.password) doc.pathao.password = body.pathao.password;
      if (body.pathao.storeId !== undefined) doc.pathao.storeId = body.pathao.storeId;
    }

    await doc.save();

    await AuditLog.create({
      action: "UPDATE_COURIER_CONFIG",
      module: "system",
      entityId: doc._id.toString(),
      summary: "Updated Steadfast / Pathao Courier API credentials",
      actorId: actor.id,
      actorName: actor.name || actor.email,
      actorRole: actor.role,
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to update courier config" },
      { status: 500 }
    );
  }
}
