import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import connectToDatabase from "@/lib/db";
import PaymentTransaction from "@/models/PaymentTransaction";
import PaymentGatewayConfig from "@/models/PaymentGatewayConfig";

async function requireAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user || (session.user as any).role !== "admin") {
    return null;
  }
  return session;
}

export async function GET(req: Request) {
  const session = await requireAdmin();
  if (!session) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  await connectToDatabase();
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim();
  const status = (searchParams.get("status") || "").trim();
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const filter: Record<string, any> = {};
  if (status && status !== "all") {
    filter.status = status;
  }
  if (from || to) {
    filter.createdAt = {};
    if (from) filter.createdAt.$gte = new Date(from);
    if (to) {
      const end = new Date(to);
      end.setHours(23, 59, 59, 999);
      filter.createdAt.$lte = end;
    }
  }
  if (q) {
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [
      { orderNumber: { $regex: escaped, $options: "i" } },
      { tranId: { $regex: escaped, $options: "i" } },
      { valId: { $regex: escaped, $options: "i" } },
      { customerName: { $regex: escaped, $options: "i" } },
      { customerEmail: { $regex: escaped, $options: "i" } },
    ];
  }

  const [transactions, configDoc] = await Promise.all([
    PaymentTransaction.find(filter).sort({ createdAt: -1 }).limit(150).lean(),
    PaymentGatewayConfig.findOne({ provider: "sslcommerz" }).lean(),
  ]);

  const maskedConfig = {
    enabled: configDoc ? configDoc.enabled : true,
    environment: configDoc?.environment || "sandbox",
    sandboxStoreId: configDoc?.sandboxStoreId || "",
    hasSandboxPassword: Boolean(configDoc?.sandboxStorePassword || process.env.SSLCOMMERZ_STORE_PASSWORD),
    liveStoreId: configDoc?.liveStoreId || "",
    hasLivePassword: Boolean(configDoc?.liveStorePassword || process.env.SSLCOMMERZ_LIVE_STORE_PASSWORD),
    sandboxApiBaseUrl: configDoc?.sandboxApiBaseUrl || "https://sandbox.sslcommerz.com",
    liveApiBaseUrl: configDoc?.liveApiBaseUrl || "https://securepay.sslcommerz.com",
    successUrl: configDoc?.successUrl || "",
    failUrl: configDoc?.failUrl || "",
    cancelUrl: configDoc?.cancelUrl || "",
    ipnUrl: configDoc?.ipnUrl || "",
  };

  return NextResponse.json({
    transactions,
    config: maskedConfig,
  });
}

export async function PUT(req: Request) {
  const session = await requireAdmin();
  if (!session) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  await connectToDatabase();
  const body = await req.json();

  const existing = await PaymentGatewayConfig.findOne({ provider: "sslcommerz" });
  const update: Record<string, any> = {
    provider: "sslcommerz",
    enabled: Boolean(body.enabled),
    environment: body.environment === "live" ? "live" : "sandbox",
    sandboxStoreId: String(body.sandboxStoreId || "").trim(),
    liveStoreId: String(body.liveStoreId || "").trim(),
    sandboxApiBaseUrl: String(body.sandboxApiBaseUrl || "https://sandbox.sslcommerz.com").trim(),
    liveApiBaseUrl: String(body.liveApiBaseUrl || "https://securepay.sslcommerz.com").trim(),
    successUrl: String(body.successUrl || "").trim(),
    failUrl: String(body.failUrl || "").trim(),
    cancelUrl: String(body.cancelUrl || "").trim(),
    ipnUrl: String(body.ipnUrl || "").trim(),
  };

  if (body.sandboxStorePassword && String(body.sandboxStorePassword).trim() !== "") {
    update.sandboxStorePassword = String(body.sandboxStorePassword).trim();
  } else if (existing?.sandboxStorePassword) {
    update.sandboxStorePassword = existing.sandboxStorePassword;
  }

  if (body.liveStorePassword && String(body.liveStorePassword).trim() !== "") {
    update.liveStorePassword = String(body.liveStorePassword).trim();
  } else if (existing?.liveStorePassword) {
    update.liveStorePassword = existing.liveStorePassword;
  }

  await PaymentGatewayConfig.findOneAndUpdate(
    { provider: "sslcommerz" },
    { $set: update },
    { upsert: true, new: true }
  );

  return NextResponse.json({ success: true });
}
