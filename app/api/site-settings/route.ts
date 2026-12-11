import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { isStaffRole } from "@/lib/rbac";
import connectToDatabase from "@/lib/db";
import SiteSettings from "@/models/SiteSettings";
import { DEFAULT_SITE_SETTINGS } from "@/lib/siteSettingsDefaults";
import { DEFAULT_STOREFRONT_THEME } from "@/lib/themePresets";

export const dynamic = "force-dynamic";

const CACHE_TTL_MS = 60_000;
const g = globalThis as typeof globalThis & {
  __siteSettingsCache?: { data: any; expiresAt: number };
};

export async function GET() {
  try {
    if (g.__siteSettingsCache && g.__siteSettingsCache.expiresAt > Date.now()) {
      return NextResponse.json(g.__siteSettingsCache.data, {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        },
      });
    }

    await connectToDatabase();
    let doc: any = await SiteSettings.findOne({ key: "global" }).lean();

    if (!doc) {
      const created = await SiteSettings.create({
        key: "global",
        ...DEFAULT_SITE_SETTINGS,
      });
      doc = created.toObject();
    }

    const merged = {
      header: { ...DEFAULT_SITE_SETTINGS.header, ...(doc.header || {}) },
      footer: {
        ...DEFAULT_SITE_SETTINGS.footer,
        ...(doc.footer || {}),
        newsletter: {
          ...DEFAULT_SITE_SETTINGS.footer.newsletter,
          ...(doc.footer?.newsletter || {}),
        },
        socials: {
          ...DEFAULT_SITE_SETTINGS.footer.socials,
          ...(doc.footer?.socials || {}),
        },
      },
      theme: {
        ...DEFAULT_STOREFRONT_THEME,
        ...(doc.theme || {}),
      },
      productPage: {
        showDeliveryExchange:
          doc.productPage?.showDeliveryExchange !== undefined
            ? Boolean(doc.productPage.showDeliveryExchange)
            : true,
        deliveryExchangeNote: doc.productPage?.deliveryExchangeNote || "",
      },
      shipping: {
        insideDhakaFee: doc.shipping?.insideDhakaFee ?? 60,
        outsideDhakaFee: doc.shipping?.outsideDhakaFee ?? 120,
        expressFee: doc.shipping?.expressFee ?? 150,
        freeShippingThreshold: doc.shipping?.freeShippingThreshold ?? 2500,
      },
    };

    g.__siteSettingsCache = {
      data: merged,
      expiresAt: Date.now() + CACHE_TTL_MS,
    };

    return NextResponse.json(merged, {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    });
  } catch (error: any) {
    console.error("GET /api/site-settings error:", error);
    return NextResponse.json(DEFAULT_SITE_SETTINGS, { status: 200 });
  }
}

export async function PUT(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || !isStaffRole((session.user as any).role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    await connectToDatabase();

    const updatePayload: Record<string, any> = {
      key: "global",
      header: body.header || DEFAULT_SITE_SETTINGS.header,
      footer: body.footer || DEFAULT_SITE_SETTINGS.footer,
      theme: body.theme || DEFAULT_STOREFRONT_THEME,
      productPage: body.productPage || DEFAULT_SITE_SETTINGS.productPage,
    };

    if (body.shipping) {
      updatePayload["shipping.insideDhakaFee"] = Number(body.shipping.insideDhakaFee ?? 60);
      updatePayload["shipping.outsideDhakaFee"] = Number(body.shipping.outsideDhakaFee ?? 120);
      updatePayload["shipping.expressFee"] = Number(body.shipping.expressFee ?? 150);
      updatePayload["shipping.freeShippingThreshold"] = Number(
        body.shipping.freeShippingThreshold ?? 2500
      );
    }

    const updated = await SiteSettings.findOneAndUpdate(
      { key: "global" },
      { $set: updatePayload },
      { upsert: true, new: true, strict: false }
    ).lean();

    g.__siteSettingsCache = undefined;
    revalidatePath("/", "layout");

    return NextResponse.json({
      header: updated.header,
      footer: updated.footer,
      theme: updated.theme || DEFAULT_STOREFRONT_THEME,
      productPage: updated.productPage || DEFAULT_SITE_SETTINGS.productPage,
      shipping: updated.shipping || DEFAULT_SITE_SETTINGS.shipping,
    });
  } catch (error: any) {
    console.error("PUT /api/site-settings error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to update site settings" },
      { status: 500 }
    );
  }
}
