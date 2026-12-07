import { NextResponse } from "next/server";
import connectToDatabase from "@/lib/db";
import SiteSettings from "@/models/SiteSettings";

export const dynamic = "force-dynamic";

function detectMimeFromBuffer(buf: Buffer, fallback = "image/png"): string {
  if (buf.length >= 4 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return "image/png";
  }
  if (buf.length >= 4 && buf[0] === 0x00 && buf[1] === 0x00 && buf[2] === 0x01 && buf[3] === 0x00) {
    return "image/x-icon";
  }
  if (buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xd8) {
    return "image/jpeg";
  }
  if (buf.length >= 4 && buf.subarray(0, 4).toString("ascii") === "RIFF") {
    return "image/webp";
  }
  if (buf.length >= 3 && buf.subarray(0, 3).toString("ascii") === "GIF") {
    return "image/gif";
  }
  const head = buf.subarray(0, 256).toString("utf8");
  if (head.includes("<svg")) {
    return "image/svg+xml";
  }
  return fallback;
}

export async function GET(req: Request) {
  try {
    await connectToDatabase();
    const doc: any = await SiteSettings.findOne({ key: "global" })
      .select("header.faviconUrl")
      .lean();

    const faviconUrl = String(doc?.header?.faviconUrl || "").trim();
    if (!faviconUrl) {
      return new NextResponse(null, { status: 404 });
    }

    if (faviconUrl.startsWith("data:")) {
      const marker = ";base64,";
      const idx = faviconUrl.indexOf(marker);
      if (idx === -1) {
        return new NextResponse(null, { status: 400 });
      }
      const declaredMime = faviconUrl.slice(5, idx) || "image/png";
      const base64Data = faviconUrl.slice(idx + marker.length);
      const buf = Buffer.from(base64Data, "base64");
      const contentType = detectMimeFromBuffer(buf, declaredMime);
      return new NextResponse(new Uint8Array(buf), {
        status: 200,
        headers: {
          "Content-Type": contentType,
          "Cache-Control": "no-store, max-age=0",
        },
      });
    }

    return NextResponse.redirect(new URL(faviconUrl, req.url));
  } catch (error) {
    console.error("GET /api/favicon error:", error);
    return new NextResponse(null, { status: 500 });
  }
}
