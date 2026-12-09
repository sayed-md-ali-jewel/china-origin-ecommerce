"use client";

import React, { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { BRAND } from "@/lib/constants";
import { LazyImage } from "@/components/ui/LazyImage";
import {
  StorefrontContainer,
  StorefrontSectionHeader,
} from "@/components/ui/StorefrontUI";
import { ArrowRight, CheckCircle2, Factory, Layers, Tag } from "lucide-react";

const HomeProductSection = dynamic(
  () =>
    import("@/components/home/HomeProductSection").then(
      (mod) => mod.HomeProductSection
    ),
  { ssr: false }
);

function useSectionInView(rootMargin = "100px 0px") {
  const ref = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    if (inView) return;
    const el = ref.current;
    if (!el) return;

    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setInView(true);
            observer.disconnect();
            break;
          }
        }
      },
      { rootMargin, threshold: 0.01 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [inView, rootMargin]);

  return { ref, inView };
}

function ProductGridSkeleton() {
  return (
    <StorefrontContainer className="space-y-6">
      <div className="flex items-end justify-between">
        <div className="space-y-2">
          <div className="h-3 w-28 rounded bg-zinc-200 dark:bg-zinc-800 animate-pulse" />
          <div className="h-7 w-52 rounded bg-zinc-200 dark:bg-zinc-800 animate-pulse" />
        </div>
        <div className="h-4 w-28 rounded bg-zinc-200 dark:bg-zinc-800 animate-pulse" />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden"
          >
            <div className="aspect-[4/5] w-full bg-zinc-200/70 dark:bg-zinc-800 animate-pulse" />
            <div className="p-3 space-y-2">
              <div className="h-3 w-16 rounded bg-zinc-200 dark:bg-zinc-800 animate-pulse" />
              <div className="h-4 w-3/4 rounded bg-zinc-200 dark:bg-zinc-800 animate-pulse" />
              <div className="h-4 w-1/3 rounded bg-zinc-200 dark:bg-zinc-800 animate-pulse" />
            </div>
          </div>
        ))}
      </div>
    </StorefrontContainer>
  );
}

export function ViewportDepartmentsSection() {
  const { ref, inView } = useSectionInView();
  const [departments, setDepartments] = useState<any[] | null>(null);

  useEffect(() => {
    if (!inView || departments !== null) return;
    let active = true;
    fetch("/api/home/section?section=departments")
      .then((res) => res.json())
      .then((data) => {
        if (active) setDepartments(data.departments || []);
      })
      .catch(() => {
        if (active) setDepartments([]);
      });
    return () => {
      active = false;
    };
  }, [inView, departments]);

  return (
    <div ref={ref} className="min-h-[320px]">
      {departments === null ? (
        <StorefrontContainer className="space-y-7">
          <div className="space-y-2">
            <div className="h-3 w-32 rounded bg-zinc-200 dark:bg-zinc-800 animate-pulse" />
            <div className="h-7 w-56 rounded bg-zinc-200 dark:bg-zinc-800 animate-pulse" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-5 lg:gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="aspect-[4/5] rounded-xl bg-zinc-200/70 dark:bg-zinc-800 animate-pulse"
              />
            ))}
          </div>
        </StorefrontContainer>
      ) : departments.length > 0 ? (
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
                className="group relative aspect-[4/5] rounded-xl overflow-hidden bg-zinc-100 dark:bg-zinc-800 border border-[var(--sf-border)] hover:border-[var(--sf-accent)] dark:border-zinc-800 transition-colors"
              >
                <LazyImage
                  src={cat.image}
                  alt={cat.name}
                  className="h-full w-full object-cover transform-gpu group-hover:scale-[1.06]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent p-6 sm:p-7 flex flex-col justify-end">
                  <span className="sf-badge uppercase tracking-widest text-[var(--sf-accent)] brightness-125">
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
                  <div className="mt-4 inline-flex items-center gap-2 sf-btn w-fit px-3.5 py-2 rounded-lg bg-[var(--sf-btn-bg)] text-[var(--sf-btn-text)] group-hover:bg-[var(--sf-btn-hover)] uppercase tracking-wider transition">
                    Shop {cat.name}{" "}
                    <ArrowRight className="w-3.5 h-3.5 transform group-hover:translate-x-1 transition" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </StorefrontContainer>
      ) : null}
    </div>
  );
}

interface ViewportProductSectionProps {
  section: "featured" | "newArrivals" | "bulkProducts";
  eyebrow: string;
  title: string;
  actionLabel: string;
  actionHref: string;
  emptyText: string;
  hideWhenEmpty?: boolean;
}

export function ViewportProductSection({
  section,
  eyebrow,
  title,
  actionLabel,
  actionHref,
  emptyText,
  hideWhenEmpty = false,
}: ViewportProductSectionProps) {
  const { ref, inView } = useSectionInView();
  const [products, setProducts] = useState<any[] | null>(null);

  useEffect(() => {
    if (!inView || products !== null) return;
    let active = true;
    fetch(`/api/home/section?section=${section}`)
      .then((res) => res.json())
      .then((data) => {
        if (active) setProducts(data.products || []);
      })
      .catch(() => {
        if (active) setProducts([]);
      });
    return () => {
      active = false;
    };
  }, [inView, products, section]);

  if (hideWhenEmpty && products !== null && products.length === 0) {
    return null;
  }

  return (
    <div ref={ref} className="min-h-[340px]">
      {products === null ? (
        <ProductGridSkeleton />
      ) : (
        <HomeProductSection
          eyebrow={eyebrow}
          title={title}
          actionLabel={actionLabel}
          actionHref={actionHref}
          products={products}
          emptyText={emptyText}
        />
      )}
    </div>
  );
}

export function ViewportMidBannerSection() {
  const { ref, inView } = useSectionInView();
  const [banner, setBanner] = useState<any | undefined>(undefined);

  useEffect(() => {
    if (!inView || banner !== undefined) return;
    let active = true;
    fetch("/api/home/section?section=midBanner")
      .then((res) => res.json())
      .then((data) => {
        if (active) setBanner(data.banner || null);
      })
      .catch(() => {
        if (active) setBanner(null);
      });
    return () => {
      active = false;
    };
  }, [inView, banner]);

  return (
    <div ref={ref} className="min-h-[200px]">
      {banner === undefined ? (
        <StorefrontContainer>
          <div className="h-52 rounded-2xl bg-zinc-200/70 dark:bg-zinc-800 animate-pulse" />
        </StorefrontContainer>
      ) : (
        <StorefrontContainer>
          <div
            style={{
              background:
                "linear-gradient(90deg, #09090B 0%, #18181B 55%, color-mix(in srgb, var(--sf-accent) 45%, #09090B) 100%)",
              borderColor: "color-mix(in srgb, var(--sf-accent) 35%, transparent)",
            }}
            className="relative rounded-2xl overflow-hidden text-white p-7 sm:p-11 border flex flex-col md:flex-row items-center justify-between gap-6"
          >
            {banner?.image && (
              <>
                <div className="absolute inset-0">
                  <LazyImage
                    src={banner.image}
                    alt={banner.title}
                    className="h-full w-full object-cover opacity-30"
                  />
                </div>
                <div className="absolute inset-0 bg-gradient-to-r from-zinc-950 via-zinc-950/85 to-zinc-950/50" />
              </>
            )}
            <div className="relative z-10 space-y-3 text-center md:text-left max-w-xl">
              <span
                style={{
                  backgroundColor: "color-mix(in srgb, var(--sf-accent) 22%, transparent)",
                  color: "var(--sf-accent)",
                }}
                className="sf-badge inline-flex items-center gap-2 px-3 py-1 rounded-full uppercase tracking-widest brightness-125"
              >
                <Tag className="w-3.5 h-3.5" />{" "}
                {banner?.badgeText?.trim() || "Seasonal Promotion"}
              </span>
              <h3 className="sf-editorial-heading text-white">
                {banner?.title || "Mid-Season Signature Offer"}
              </h3>
              <p className="sf-body text-zinc-300">
                {(() => {
                  const sub = banner?.subtitle?.trim() || "";
                  const code = banner?.promoCode?.trim() || "";
                  if (!sub && !code) {
                    return (
                      <>
                        Apply code{" "}
                        <span
                          style={{
                            color: "var(--sf-accent)",
                            borderColor: "color-mix(in srgb, var(--sf-accent) 40%, transparent)",
                          }}
                          className="font-semibold bg-black/50 px-2 py-0.5 rounded border brightness-125"
                        >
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
                        <span
                          style={{
                            color: "var(--sf-accent)",
                            borderColor: "color-mix(in srgb, var(--sf-accent) 40%, transparent)",
                          }}
                          className="font-semibold bg-black/50 px-2 py-0.5 rounded border brightness-125"
                        >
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
                          <span
                            style={{
                              color: "var(--sf-accent)",
                              borderColor: "color-mix(in srgb, var(--sf-accent) 40%, transparent)",
                            }}
                            className="font-semibold bg-black/50 px-2 py-0.5 rounded border brightness-125"
                          >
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
                href={banner?.link || "/shop"}
                className="sf-btn h-11 px-6 bg-[var(--sf-btn-bg)] hover:bg-[var(--sf-btn-hover)] text-[var(--sf-btn-text)] uppercase tracking-wider rounded-lg inline-flex items-center transition"
              >
                {banner?.ctaLabel?.trim() || "Shop Now"}
              </Link>
              {(() => {
                const secLabel = banner
                  ? banner?.secondaryCtaLabel?.trim()
                  : "Track Order";
                const secHref =
                  banner?.secondaryCtaLink?.trim() || "/order-tracking";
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
      )}
    </div>
  );
}

export function ViewportWholesaleSection() {
  const { ref, inView } = useSectionInView();
  const [activeWholesale, setActiveWholesale] = useState<any | undefined>(
    undefined
  );

  useEffect(() => {
    if (!inView || activeWholesale !== undefined) return;
    let active = true;
    fetch("/api/home/section?section=wholesale")
      .then((res) => res.json())
      .then((data) => {
        if (active) setActiveWholesale(data.banner || null);
      })
      .catch(() => {
        if (active) setActiveWholesale(null);
      });
    return () => {
      active = false;
    };
  }, [inView, activeWholesale]);

  if (activeWholesale === undefined) {
    return (
      <div ref={ref} className="min-h-[360px]">
        <div className="w-full h-[360px] bg-zinc-200/60 dark:bg-zinc-900 animate-pulse" />
      </div>
    );
  }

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
    <div ref={ref}>
      <section className="w-full bg-zinc-900 text-white py-14 sm:py-16 relative overflow-hidden">
        {activeWholesale?.image ? (
          <>
            <div className="absolute inset-0">
              <LazyImage
                src={activeWholesale.image}
                alt={activeWholesale.title || "Wholesale"}
                className="h-full w-full object-cover opacity-20"
              />
            </div>
            <div className="absolute inset-0 bg-zinc-900/80" />
          </>
        ) : (
          <div className="absolute right-0 top-0 bottom-0 w-1/3 opacity-10 pointer-events-none hidden lg:block">
            <Factory className="w-full h-full text-[var(--sf-accent)]" />
          </div>
        )}

        <StorefrontContainer className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center relative z-10">
          <div className="lg:col-span-7 space-y-5">
            <span
              style={{
                backgroundColor: "color-mix(in srgb, var(--sf-accent) 22%, transparent)",
                color: "var(--sf-accent)",
              }}
              className="sf-badge inline-flex items-center gap-2 px-3 py-1 rounded-full uppercase tracking-widest brightness-125"
            >
              <Layers className="w-3.5 h-3.5" />{" "}
              {activeWholesale?.badgeText?.trim() || "China-Origin Direct Wholesale"}
            </span>

            <h2 className="sf-editorial-heading text-white">
              {activeWholesale?.title?.trim() ||
                "Power Your Store With Direct Factory Volume"}
            </h2>

            <p className="sf-body text-zinc-300">
              {activeWholesale?.subtitle?.trim() ||
                `Whether you run a boutique, retail chain, or online apparel label, ${BRAND.name} provides factory-direct sourcing, custom labeling, pre-pack size assortments, and tiered wholesale pricing.`}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
              {wsFeatures.map((feat: any, fi: number) => (
                <div key={fi} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[var(--sf-accent)] brightness-125 flex-shrink-0 mt-0.5" />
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
                className="sf-btn h-11 px-6 bg-[var(--sf-btn-bg)] hover:bg-[var(--sf-btn-hover)] text-[var(--sf-btn-text)] uppercase tracking-wider rounded-lg inline-flex items-center gap-2 transition"
              >
                {activeWholesale?.ctaLabel?.trim() || "Open Bulk Matrix"}{" "}
                <ArrowRight className="w-4 h-4" />
              </Link>
              {secCtaLabel && (
                <Link
                  href={secCtaHref}
                  className="sf-btn h-11 px-6 border border-zinc-700 hover:bg-zinc-800 hover:border-[var(--sf-accent)] text-white uppercase tracking-wider rounded-lg inline-flex items-center transition"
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
                  <span className="font-semibold text-[var(--sf-accent)] brightness-125">
                    {st.value}
                  </span>
                </div>
              ))}
            </div>
            <Link
              href={activeWholesale?.rfqCtaLink?.trim() || "/bulk-order#rfq-form"}
              className="sf-btn w-full h-11 bg-white text-zinc-950 hover:bg-[var(--sf-accent)] hover:text-white uppercase tracking-wider rounded-lg inline-flex items-center justify-center transition"
            >
              {activeWholesale?.rfqCtaLabel?.trim() || "Request Custom RFQ"}
            </Link>
          </div>
        </StorefrontContainer>
      </section>
    </div>
  );
}
