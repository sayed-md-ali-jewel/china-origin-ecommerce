import Link from "next/link";
import Image from "next/image";
import { BRAND, CATEGORIES } from "@/lib/constants";
import ProductCard from "@/components/products/ProductCard";
import HeroBannerSlider from "@/components/home/HeroBannerSlider";
import { ValuePillarsStrip } from "@/components/home/ValuePillarsStrip";
import { HomeProductSection } from "@/components/home/HomeProductSection";
import {
  StorefrontContainer,
  StorefrontProductGrid,
  StorefrontSectionHeader,
} from "@/components/ui/StorefrontUI";
import connectToDatabase from "@/lib/db";
import Product from "@/models/Product";
import Banner from "@/models/Banner";
import Department, { ensureDefaultDepartments } from "@/models/Department";
import SiteSettings from "@/models/SiteSettings";
import { DEFAULT_SITE_SETTINGS } from "@/lib/siteSettingsDefaults";
import {
  ArrowRight,
  Layers,
  ShieldCheck,
  CheckCircle2,
  Factory,
  Truck,
  RotateCcw,
  Banknote,
  Tag,
} from "lucide-react";

export const dynamic = "force-dynamic";

async function getHomeData() {
  try {
    await connectToDatabase();
    await ensureDefaultDepartments();
    const projection =
      "title slug brand category subCategory price discountPrice basePrice salePrice images sizes colors variants bulkTiers isNewArrival isFeatured isBulkAvailable moq bulkPricing ratingAvg ratingCount media";

    const [featured, newArrivals, bulkProducts, activeBanners, activeDepartments, siteSettingsDoc] = await Promise.all([
      Product.find({ isFeatured: true, isActive: { $ne: false } })
        .select(projection)
        .limit(10)
        .lean(),
      Product.find({ isNewArrival: true, isActive: { $ne: false } })
        .select(projection)
        .sort({ createdAt: -1 })
        .limit(15)
        .lean(),
      Product.find({ isBulkAvailable: true, isActive: { $ne: false } })
        .select(projection)
        .limit(5)
        .lean(),
      Banner.find({ isActive: true }).sort({ order: 1, createdAt: -1 }).lean(),
      Department.find({ isActive: true }).sort({ order: 1, createdAt: 1 }).lean(),
      SiteSettings.findOne({ key: "global" }).lean(),
    ]);

    const featuredList = JSON.parse(JSON.stringify(featured));
    const featuredIds = new Set(featuredList.map((p: any) => String(p._id)));

    const rawNew = JSON.parse(JSON.stringify(newArrivals));
    const dedupedNew = rawNew.filter((p: any) => !featuredIds.has(String(p._id)));
    const finalNewArrivals = (dedupedNew.length >= 5 ? dedupedNew : rawNew).slice(0, 10);

    const parsedBanners = JSON.parse(JSON.stringify(activeBanners));

    const parsedSettings = siteSettingsDoc ? JSON.parse(JSON.stringify(siteSettingsDoc)) : null;
    const homePillars =
      parsedSettings?.homePillars && parsedSettings.homePillars.length > 0
        ? parsedSettings.homePillars
        : DEFAULT_SITE_SETTINGS.homePillars || [];

    return {
      featured: featuredList,
      newArrivals: finalNewArrivals,
      bulkProducts: JSON.parse(JSON.stringify(bulkProducts)),
      heroBanners: parsedBanners.filter((b: any) => b.position === "hero"),
      midBanners: parsedBanners.filter((b: any) => b.position === "mid"),
      wholesaleBanners: parsedBanners.filter((b: any) => b.position === "sidebar"),
      departments: JSON.parse(JSON.stringify(activeDepartments)),
      homePillars,
    };
  } catch (error) {
    console.error("Home data fetch error:", error);
    return {
      featured: [],
      newArrivals: [],
      bulkProducts: [],
      heroBanners: [],
      midBanners: [],
      wholesaleBanners: [],
      departments: CATEGORIES.map((c) => ({ ...c, href: `/${c.slug}`, eyebrow: "Collection" })),
      homePillars: DEFAULT_SITE_SETTINGS.homePillars || [],
    };
  }
}

export default async function HomePage() {
  const {
    featured,
    newArrivals,
    bulkProducts,
    heroBanners,
    midBanners,
    wholesaleBanners,
    departments,
    homePillars,
  } = await getHomeData();
  const activeMidBanner = midBanners[0] || null;
  const activeWholesale: any = wholesaleBanners[0] || null;

  return (
    <div className="space-y-14 sm:space-y-20 pb-20 w-full overflow-x-hidden">
      {/* 1. Dynamic Full-Width Editorial Hero Section */}
      <HeroBannerSlider banners={heroBanners} brandName={BRAND.name} />

      {/* 2. Dynamic Value Pillars Strip */}
      <ValuePillarsStrip pillars={homePillars} />

      {/* 3. Dynamic Shop By Department */}
      {departments.length > 0 && (
        <StorefrontContainer className="space-y-7">
          <StorefrontSectionHeader
            eyebrow="Shop By Department"
            title="Curated Collections"
            actionLabel="Browse All Categories"
            actionHref="/shop"
          />

          <div
            className={`grid grid-cols-1 md:grid-cols-3 ${
              departments.length >= 4 ? "lg:grid-cols-4" : ""
            } gap-5 lg:gap-6`}
          >
            {departments.map((cat: any) => (
              <Link
                key={cat._id || cat.slug}
                href={cat.href || `/${cat.slug}`}
                className="group relative aspect-[4/5] rounded-xl overflow-hidden bg-zinc-100 dark:bg-zinc-800 border border-zinc-200/70 dark:border-zinc-800"
              >
                <Image
                  src={cat.image}
                  alt={cat.name}
                  fill
                  className="object-cover group-hover:scale-105 transition duration-700 ease-out"
                  sizes="(max-width: 768px) 100vw, 33vw"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent p-6 sm:p-7 flex flex-col justify-end">
                  <span className="sf-badge uppercase tracking-widest text-amber-300">
                    {cat.eyebrow || "Collection"}
                  </span>
                  <h3 className="text-2xl font-semibold text-white tracking-tight mt-1">
                    {cat.name}
                  </h3>
                  {cat.subCategories?.length > 0 && (
                    <p className="sf-helper text-zinc-300 mt-1.5 line-clamp-1">
                      {cat.subCategories.slice(0, 4).join(" • ")}
                    </p>
                  )}
                  <div className="mt-4 inline-flex items-center gap-2 sf-btn text-white uppercase tracking-wider group-hover:text-amber-300 transition">
                    Shop {cat.name}{" "}
                    <ArrowRight className="w-3.5 h-3.5 transform group-hover:translate-x-1 transition" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </StorefrontContainer>
      )}

      {/* 4. Featured Capsule (with Gender & Product Type filters) */}
      <HomeProductSection
        eyebrow="Handpicked Styles"
        title="Featured Capsule"
        actionLabel="View All Featured"
        actionHref="/shop?isFeatured=true"
        products={featured}
        emptyText="No featured products available yet."
        prioritizeFirstRow
      />

      {/* 5. Dynamic Promotional Banner (Georgia Headline) */}
      <StorefrontContainer>
        <div className="relative rounded-2xl overflow-hidden bg-gradient-to-r from-zinc-950 via-zinc-900 to-amber-950 text-white p-7 sm:p-11 border border-amber-900/30 flex flex-col md:flex-row items-center justify-between gap-6">
          {activeMidBanner?.image && (
            <>
              <Image
                src={activeMidBanner.image}
                alt={activeMidBanner.title}
                fill
                className="object-cover opacity-30"
                sizes="100vw"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-zinc-950 via-zinc-950/85 to-zinc-950/50" />
            </>
          )}
          <div className="relative z-10 space-y-3 text-center md:text-left max-w-xl">
            <span className="sf-badge inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 uppercase tracking-widest">
              <Tag className="w-3.5 h-3.5" />{" "}
              {(activeMidBanner as any)?.badgeText?.trim() || "Seasonal Promotion"}
            </span>
            <h3 className="sf-editorial-heading text-white">
              {activeMidBanner?.title || "Mid-Season Signature Offer"}
            </h3>
            <p className="sf-body text-zinc-300">
              {(() => {
                const sub = activeMidBanner?.subtitle?.trim() || "";
                const code = (activeMidBanner as any)?.promoCode?.trim() || "";
                if (!sub && !code) {
                  return (
                    <>
                      Apply code{" "}
                      <span className="font-semibold text-amber-300 bg-black/50 px-2 py-0.5 rounded border border-amber-500/30">
                        LUXE15
                      </span>{" "}
                      at checkout to enjoy 15% off qualifying orders.
                    </>
                  );
                }
                if (sub && code && sub.includes("{code}")) {
                  const [before, ...rest] = sub.split("{code}");
                  return (
                    <>
                      {before}
                      <span className="font-semibold text-amber-300 bg-black/50 px-2 py-0.5 rounded border border-amber-500/30">
                        {code}
                      </span>
                      {rest.join("{code}")}
                    </>
                  );
                }
                return (
                  <>
                    {sub || "Apply code at checkout to enjoy exclusive savings."}
                    {code && (
                      <>
                        {" "}
                        <span className="font-semibold text-amber-300 bg-black/50 px-2 py-0.5 rounded border border-amber-500/30">
                          {code}
                        </span>
                      </>
                    )}
                  </>
                );
              })()}
            </p>
          </div>
          <div className="relative z-10 flex items-center gap-3 flex-shrink-0">
            <Link
              href={activeMidBanner?.link || "/shop"}
              className="sf-btn h-11 px-6 bg-amber-500 hover:bg-amber-400 text-zinc-950 uppercase tracking-wider rounded-lg inline-flex items-center transition"
            >
              {(activeMidBanner as any)?.ctaLabel?.trim() || "Shop Now"}
            </Link>
            {(() => {
              const secLabel = activeMidBanner
                ? (activeMidBanner as any)?.secondaryCtaLabel?.trim()
                : "Track Order";
              const secHref =
                (activeMidBanner as any)?.secondaryCtaLink?.trim() ||
                "/order-tracking";
              if (!secLabel) return null;
              return (
                <Link
                  href={secHref}
                  className="sf-btn h-11 px-5 border border-zinc-700 hover:border-zinc-500 text-zinc-200 hover:text-white uppercase tracking-wider rounded-lg inline-flex items-center transition"
                >
                  {secLabel}
                </Link>
              );
            })()}
          </div>
        </div>
      </StorefrontContainer>

      {/* 6. New Seasonal Arrivals (with Gender & Product Type filters) */}
      <HomeProductSection
        eyebrow="Fresh Arrivals"
        title="New Seasonal Arrivals"
        actionLabel="View All New"
        actionHref="/shop?sort=newest"
        products={newArrivals}
        emptyText="No new arrivals available yet."
      />

      {/* 7. Brand Storytelling & China-Origin Direct Wholesale (Georgia Editorial Heading) */}
      {(() => {
        const wsFeatures =
          Array.isArray(activeWholesale?.features) && activeWholesale.features.length > 0
            ? activeWholesale.features
            : [
                { title: "Low MOQ:", text: "Minimum runs starting from 20 pieces per style." },
                { title: "Tier Discounts:", text: "Up to 45% off retail sticker prices." },
                { title: "Flexible Payment:", text: "40% advance deposit with balance on dispatch." },
                { title: "Matrix Ordering:", text: "Instant batch size/color matrix support." },
              ];
        const wsStats =
          Array.isArray(activeWholesale?.rfqStats) && activeWholesale.rfqStats.length > 0
            ? activeWholesale.rfqStats
            : [
                { label: "Quote Turnaround:", value: "Under 24 Hours" },
                { label: "Quote Validity:", value: "14 Business Days" },
                { label: "Custom Labeling:", value: "From 100 pcs" },
              ];
        const secCtaLabel = activeWholesale
          ? activeWholesale.secondaryCtaLabel?.trim()
          : "Register Wholesale Account";
        const secCtaHref =
          activeWholesale?.secondaryCtaLink?.trim() || "/wholesale/register";

        return (
          <section className="w-full bg-zinc-900 text-white py-14 sm:py-16 relative overflow-hidden">
            {activeWholesale?.image ? (
              <>
                <Image
                  src={activeWholesale.image}
                  alt={activeWholesale.title || "Wholesale"}
                  fill
                  className="object-cover opacity-20"
                  sizes="100vw"
                />
                <div className="absolute inset-0 bg-zinc-900/80" />
              </>
            ) : (
              <div className="absolute right-0 top-0 bottom-0 w-1/3 opacity-10 pointer-events-none hidden lg:block">
                <Factory className="w-full h-full text-amber-400" />
              </div>
            )}

            <StorefrontContainer className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center relative z-10">
              <div className="lg:col-span-7 space-y-5">
                <span className="sf-badge inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 uppercase tracking-widest">
                  <Layers className="w-3.5 h-3.5" />{" "}
                  {activeWholesale?.badgeText?.trim() || "China-Origin Direct Wholesale"}
                </span>

                <h2 className="sf-editorial-heading text-white">
                  {activeWholesale?.title?.trim() || "Power Your Store With Direct Factory Volume"}
                </h2>

                <p className="sf-body text-zinc-300">
                  {activeWholesale?.subtitle?.trim() ||
                    `Whether you run a boutique, retail chain, or online apparel label, ${BRAND.name} provides factory-direct sourcing, custom labeling, pre-pack size assortments, and tiered wholesale pricing.`}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
                  {wsFeatures.map((feat: any, fi: number) => (
                    <div key={fi} className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                      <span className="sf-helper text-zinc-300">
                        {feat.title && <strong className="text-white">{feat.title}</strong>}{" "}
                        {feat.text}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pt-3 flex flex-wrap gap-3">
                  <Link
                    href={activeWholesale?.link?.trim() || "/bulk-order"}
                    className="sf-btn h-11 px-6 bg-amber-500 hover:bg-amber-400 text-zinc-950 uppercase tracking-wider rounded-lg inline-flex items-center gap-2 transition"
                  >
                    {activeWholesale?.ctaLabel?.trim() || "Open Bulk Matrix"}{" "}
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  {secCtaLabel && (
                    <Link
                      href={secCtaHref}
                      className="sf-btn h-11 px-6 border border-zinc-700 hover:bg-zinc-800 text-white uppercase tracking-wider rounded-lg inline-flex items-center transition"
                    >
                      {secCtaLabel}
                    </Link>
                  )}
                </div>
              </div>

              <div className="lg:col-span-5 bg-zinc-950 p-6 sm:p-8 rounded-xl border border-zinc-800 space-y-4">
                <h3 className="sf-card-heading text-white">
                  {activeWholesale?.rfqTitle?.trim() || "Request a Commercial Quotation"}
                </h3>
                <p className="sf-helper text-zinc-400 leading-relaxed">
                  {activeWholesale?.rfqDescription?.trim() ||
                    "Submit your target quantities, sizes, and delivery schedule. Our wholesale desk issues formal PDF quotations within 24 hours."}
                </p>
                <div className="p-4 bg-zinc-900 rounded-lg border border-zinc-800 space-y-2.5 sf-helper">
                  {wsStats.map((st: any, si: number) => (
                    <div key={si} className="flex justify-between text-zinc-300">
                      <span>{st.label}</span>
                      <span className="font-semibold text-amber-400">{st.value}</span>
                    </div>
                  ))}
                </div>
                <Link
                  href={activeWholesale?.rfqCtaLink?.trim() || "/bulk-order#rfq-form"}
                  className="sf-btn w-full h-11 bg-white text-zinc-950 hover:bg-zinc-200 uppercase tracking-wider rounded-lg inline-flex items-center justify-center transition"
                >
                  {activeWholesale?.rfqCtaLabel?.trim() || "Request Custom RFQ"}
                </Link>
              </div>
            </StorefrontContainer>
          </section>
        );
      })()}

      {/* 8. Popular for Bulk & Corporate Orders (with Gender & Product Type filters) */}
      {bulkProducts.length > 0 && (
        <HomeProductSection
          eyebrow="Wholesale Ready"
          title="Popular for Bulk & Corporate Orders"
          actionLabel="Configure in Matrix"
          actionHref="/bulk-order"
          products={bulkProducts}
          emptyText="No wholesale products available yet."
        />
      )}
    </div>
  );
}
