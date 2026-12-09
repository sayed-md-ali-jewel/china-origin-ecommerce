import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { isStaffRole } from "@/lib/rbac";
import { pathaoService } from "@/lib/courier/providers/pathao.service";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || !isStaffRole((session.user as any).role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type") || "stores";

    if (type === "stores") {
      const stores = await pathaoService.getStores();
      return NextResponse.json({ stores });
    }
    if (type === "cities") {
      const cities = await pathaoService.getCities();
      return NextResponse.json({ cities });
    }
    if (type === "zones") {
      const cityId = Number(searchParams.get("cityId"));
      if (!cityId) return NextResponse.json({ error: "cityId required" }, { status: 400 });
      const zones = await pathaoService.getZones(cityId);
      return NextResponse.json({ zones });
    }
    if (type === "areas") {
      const zoneId = Number(searchParams.get("zoneId"));
      if (!zoneId) return NextResponse.json({ error: "zoneId required" }, { status: 400 });
      const areas = await pathaoService.getAreas(zoneId);
      return NextResponse.json({ areas });
    }

    return NextResponse.json({ error: "Invalid type parameter" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Pathao lookup failed" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || !isStaffRole((session.user as any).role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const body = await req.json();
    const result = await pathaoService.calculatePrice({
      storeId: body.storeId ? Number(body.storeId) : undefined,
      itemWeight: Number(body.itemWeight || 0.5),
      recipientCity: Number(body.recipientCity || 1),
      recipientZone: Number(body.recipientZone || 1),
      deliveryType: body.deliveryType === 12 ? 12 : 48,
    });
    return NextResponse.json({ estimate: result });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to calculate Pathao delivery charge" },
      { status: 500 }
    );
  }
}
