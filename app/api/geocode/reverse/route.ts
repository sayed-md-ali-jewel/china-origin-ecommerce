import { NextResponse } from "next/server";
import { matchBdLocationFromGeocode } from "@/lib/bdLocations";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const lat = Number(searchParams.get("lat"));
    const lon = Number(searchParams.get("lon"));

    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      return NextResponse.json(
        { error: "Valid latitude and longitude are required" },
        { status: 400 }
      );
    }

    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
      lat
    )}&lon=${encodeURIComponent(lon)}&addressdetails=1&accept-language=en`;

    const res = await fetch(url, {
      headers: {
        "User-Agent": "AuraApparelCheckout/1.0 (https://aura-apparel.local)",
        Accept: "application/json",
      },
      cache: "no-store",
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: "Location lookup service unavailable" },
        { status: 502 }
      );
    }

    const data = await res.json();
    const matched = matchBdLocationFromGeocode(
      data?.address || {},
      data?.display_name
    );

    return NextResponse.json({
      ...matched,
      displayName: data?.display_name || "",
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Failed to detect address" },
      { status: 500 }
    );
  }
}
