import { BRAND } from "@/lib/constants";
import HeroBannerSlider from "@/components/home/HeroBannerSlider";
import { ValuePillarsStrip } from "@/components/home/ValuePillarsStrip";
import {
  ViewportDepartmentsSection,
  ViewportMidBannerSection,
  ViewportProductSection,
  ViewportWholesaleSection,
} from "@/components/home/ViewportHomeSections";
import connectToDatabase from "@/lib/db";
import Banner from "@/models/Banner";
import SiteSettings from "@/models/SiteSettings";
import { DEFAULT_SITE_SETTINGS } from "@/lib/siteSettingsDefaults";

export const dynamic = "force-dynamic";

async function getAboveTheFoldHomeData() {
  try {
    await connectToDatabase();
    const [heroBanners, siteSettingsDoc] = await Promise.all([
      Banner.find({ isActive: true, position: "hero" })
        .sort({ order: 1, createdAt: -1 })
        .lean(),
      SiteSettings.findOne({ key: "global" }).lean(),
    ]);

    const parsedSettings = siteSettingsDoc
      ? JSON.parse(JSON.stringify(siteSettingsDoc))
      : null;
    const homePillars =
      parsedSettings?.homePillars && parsedSettings.homePillars.length > 0
        ? parsedSettings.homePillars
        : DEFAULT_SITE_SETTINGS.homePillars || [];

    return {
      heroBanners: JSON.parse(JSON.stringify(heroBanners)),
      homePillars,
    };
  } catch (error) {
    console.error("Home above-the-fold data fetch error:", error);
    return {
      heroBanners: [],
      homePillars: DEFAULT_SITE_SETTINGS.homePillars || [],
    };
  }
}

export default async function HomePage() {
  const { heroBanners, homePillars } = await getAboveTheFoldHomeData();

  return (
    <div className="space-y-14 sm:space-y-20 pb-20 w-full overflow-x-hidden">
      {/* 1. Above-the-fold Editorial Hero Section */}
      <HeroBannerSlider banners={heroBanners} brandName={BRAND.name} />

      {/* 2. Above-the-fold Value Pillars Strip */}
      <ValuePillarsStrip pillars={homePillars} />

      {/* 3. Shop By Department (Viewport-triggered API & component load) */}
      <ViewportDepartmentsSection />

      {/* 4. Featured Capsule (Viewport-triggered API & component load) */}
      <ViewportProductSection
        section="featured"
        eyebrow="Handpicked Styles"
        title="Featured Capsule"
        actionLabel="View All Featured"
        actionHref="/shop?isFeatured=true"
        emptyText="No featured products available yet."
      />

      {/* 5. Promotional Mid-Banner (Viewport-triggered API & component load) */}
      <ViewportMidBannerSection />

      {/* 6. New Seasonal Arrivals (Viewport-triggered API & component load) */}
      <ViewportProductSection
        section="newArrivals"
        eyebrow="Fresh Arrivals"
        title="New Seasonal Arrivals"
        actionLabel="View All New"
        actionHref="/shop?sort=newest"
        emptyText="No new arrivals available yet."
      />

      {/* 7. Wholesale & B2B Banner (Viewport-triggered API & component load) */}
      <ViewportWholesaleSection />

      {/* 8. Popular for Bulk & Corporate Orders (Viewport-triggered API & component load) */}
      <ViewportProductSection
        section="bulkProducts"
        eyebrow="Wholesale Ready"
        title="Popular for Bulk & Corporate Orders"
        actionLabel="Configure in Matrix"
        actionHref="/bulk-order"
        emptyText="No wholesale products available yet."
        hideWhenEmpty
      />
    </div>
  );
}
