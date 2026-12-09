"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { STANDARD_SIZES, STANDARD_COLORS, CATEGORIES } from "@/lib/constants";
import { IProduct } from "@/types";
import {
  SlidersHorizontal,
  X,
  Check,
  Building2,
  ArrowUpDown,
  Search,
  Ruler,
} from "lucide-react";
import { FilterSection, PriceRangeSlider } from "./plp/FilterPrimitives";
import { SizeGuideDrawer } from "./pdp/SizeGuideDrawer";

interface ProductFiltersProps {
  categorySlug?: string;
  subCategories?: readonly string[] | string[];
  products?: IProduct[];
  totalResults?: number;
}

const PRICE_PRESETS = [
  { label: "Under ৳1,000", min: 0, max: 1000 },
  { label: "৳1,000–3,000", min: 1000, max: 3000 },
  { label: "৳3,000–5,000", min: 3000, max: 5000 },
  { label: "৳5,000+", min: 5000, max: 10000 },
];

const SORT_OPTIONS = [
  { value: "newest", label: "Newest Arrivals" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "popular", label: "Most Popular" },
];

function isLightHex(hex: string): boolean {
  const c = hex.replace("#", "");
  if (c.length !== 6) return false;
  const r = parseInt(c.slice(0, 2), 16);
  const g = parseInt(c.slice(2, 4), 16);
  const b = parseInt(c.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 180;
}

export default function ProductFilters({
  categorySlug,
  subCategories = [],
  products = [],
  totalResults,
}: ProductFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const currentCategory = categorySlug || searchParams?.get("category") || "";
  const currentSubs = (searchParams?.get("subCategory") || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const currentSizes = (searchParams?.get("size") || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const currentColors = (searchParams?.get("color") || "")
    .split(",")
    .map((c) => c.trim())
    .filter(Boolean);
  const currentMinPrice = Number(searchParams?.get("minPrice") || 0);
  const currentMaxPrice = Number(searchParams?.get("maxPrice") || 10000);
  const hasPriceFilter = Boolean(
    searchParams?.get("minPrice") || searchParams?.get("maxPrice")
  );
  const currentBulk = searchParams?.get("isBulkAvailable") === "true";
  const currentMaxMoq = Number(searchParams?.get("maxMoq") || 100);
  const currentInStock = searchParams?.get("inStock") === "true";
  const currentOnSale = searchParams?.get("onSale") === "true";
  const currentNew = searchParams?.get("isNewArrival") === "true";
  const currentSort = searchParams?.get("sort") || "newest";

  const [minPriceDraft, setMinPriceDraft] = useState(currentMinPrice);
  const [maxPriceDraft, setMaxPriceDraft] = useState(currentMaxPrice);
  const [moqDraft, setMoqDraft] = useState(currentMaxMoq);
  const [catQuery, setCatQuery] = useState("");
  const [showAllCats, setShowAllCats] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [mobileSortOpen, setMobileSortOpen] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  useEffect(() => {
    setMinPriceDraft(currentMinPrice);
    setMaxPriceDraft(currentMaxPrice);
  }, [currentMinPrice, currentMaxPrice]);

  useEffect(() => {
    setMoqDraft(currentMaxMoq);
  }, [currentMaxMoq]);

  const updateParams = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams ? searchParams.toString() : "");
    Object.entries(updates).forEach(([k, v]) => {
      if (v === null || v === "") params.delete(k);
      else params.set(k, v);
    });
    params.set("page", "1");
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname || "/shop");
  };

  const toggleMultiParam = (key: string, currentList: string[], item: string) => {
    const exists = currentList.some((x) => x.toLowerCase() === item.toLowerCase());
    const next = exists
      ? currentList.filter((x) => x.toLowerCase() !== item.toLowerCase())
      : [...currentList, item];
    updateParams({ [key]: next.length > 0 ? next.join(",") : null });
  };

  // Debounced price sync
  useEffect(() => {
    if (minPriceDraft === currentMinPrice && maxPriceDraft === currentMaxPrice) return;
    const t = setTimeout(() => {
      updateParams({
        minPrice: minPriceDraft > 0 ? String(minPriceDraft) : null,
        maxPrice: maxPriceDraft < 10000 ? String(maxPriceDraft) : null,
      });
    }, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [minPriceDraft, maxPriceDraft]);

  const handleReset = () => {
    setMinPriceDraft(0);
    setMaxPriceDraft(10000);
    router.push(categorySlug ? `/${categorySlug}` : "/shop");
  };

  const activeCount =
    (!categorySlug && currentCategory ? 1 : 0) +
    currentSubs.length +
    currentSizes.length +
    currentColors.length +
    (hasPriceFilter ? 1 : 0) +
    (currentBulk ? 1 : 0) +
    (currentInStock ? 1 : 0) +
    (currentOnSale ? 1 : 0) +
    (currentNew ? 1 : 0);

  // Faceted counts computed from current products
  const facets = useMemo(() => {
    const deptCounts: Record<string, number> = { men: 0, women: 0, kids: 0 };
    const catCounts: Record<string, number> = {};
    const sizeCounts: Record<string, number> = {};
    const colorCounts: Record<string, number> = {};

    products.forEach((p) => {
      const cat = (p.category || "").toLowerCase();
      if (deptCounts[cat] !== undefined) deptCounts[cat] += 1;
      if (p.subCategory) {
        catCounts[p.subCategory] = (catCounts[p.subCategory] || 0) + 1;
      }
      (p.sizes || []).forEach((s: any) => {
        const name = typeof s === "string" ? s : s.name;
        if (name) sizeCounts[name] = (sizeCounts[name] || 0) + 1;
      });
      (p.colors || []).forEach((c: any) => {
        const name = typeof c === "string" ? c : c.name;
        if (name) colorCounts[name] = (colorCounts[name] || 0) + 1;
      });
    });

    return { deptCounts, catCounts, sizeCounts, colorCounts };
  }, [products]);

  const resolvedCategories = useMemo(() => {
    if (subCategories.length > 0) return [...subCategories];
    if (currentCategory) {
      return (
        CATEGORIES.find((c) => c.slug === currentCategory.toLowerCase())
          ?.subCategories || []
      );
    }
    const all = Array.from(
      new Set(CATEGORIES.flatMap((c) => [...c.subCategories]))
    );
    return all;
  }, [subCategories, currentCategory]);

  const filteredCategories = resolvedCategories.filter((c) =>
    c.toLowerCase().includes(catQuery.trim().toLowerCase())
  );
  const visibleCategories = showAllCats
    ? filteredCategories
    : filteredCategories.slice(0, 6);

  const filterBody = (
    <div className="space-y-1">
      {/* Header */}
      <div className="flex items-center justify-between pb-3.5 border-b border-zinc-100 dark:border-zinc-800">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
            <SlidersHorizontal className="h-3.5 w-3.5" />
          </span>
          <span className="text-sm font-bold tracking-tight text-zinc-950 dark:text-white">
            Filters
          </span>
          {activeCount > 0 && (
            <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-zinc-950 px-1.5 text-[10px] font-bold text-white dark:bg-amber-500 dark:text-zinc-950">
              {activeCount}
            </span>
          )}
        </div>
        {activeCount > 0 && (
          <button
            type="button"
            onClick={handleReset}
            className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700 hover:bg-amber-100 transition-colors dark:bg-amber-950/40 dark:text-amber-400"
          >
            Clear all
          </button>
        )}
      </div>

      {/* Prominent Wholesale Mode Control */}
      <div
        className={`my-3.5 rounded-xl border p-2.5 space-y-2 transition-colors ${
          currentBulk
            ? "border-amber-200 bg-amber-50/60 dark:border-amber-900/60 dark:bg-amber-950/30"
            : "border-zinc-200/80 bg-zinc-50/70 dark:border-zinc-800 dark:bg-zinc-950/50"
        }`}
      >
        <div className="grid grid-cols-2 rounded-[8px] bg-zinc-200/70 p-0.5 dark:bg-zinc-900">
          <button
            type="button"
            onClick={() =>
              updateParams({ isBulkAvailable: null, maxMoq: null })
            }
            className={`h-8 !rounded-[6px] text-xs font-semibold transition-all ${
              !currentBulk
                ? "bg-white text-zinc-950 shadow-xs dark:bg-zinc-800 dark:text-white"
                : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400"
            }`}
          >
            Retail
          </button>
          <button
            type="button"
            onClick={() => updateParams({ isBulkAvailable: "true" })}
            className={`inline-flex h-8 items-center justify-center gap-1.5 !rounded-[6px] text-xs font-semibold transition-all ${
              currentBulk
                ? "bg-[var(--sf-accent)] text-white shadow-xs"
                : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400"
            }`}
          >
            <Building2 className="h-3.5 w-3.5" />
            Wholesale
          </button>
        </div>
        <p className="px-1 text-[11px] leading-snug text-zinc-500 dark:text-zinc-400">
          {currentBulk
            ? "Showing tiered B2B pricing & low-MOQ styles."
            : "Switch to Wholesale for bulk pricing & MOQ."}
        </p>

        {currentBulk && (
          <div className="pt-1 space-y-1">
            <div className="flex justify-between text-[11px] font-medium text-amber-900 dark:text-amber-200">
              <span>MOQ up to</span>
              <span className="font-bold tabular-nums">{moqDraft} pcs</span>
            </div>
            <input
              type="range"
              min={5}
              max={100}
              step={5}
              value={moqDraft}
              onChange={(e) => setMoqDraft(Number(e.target.value))}
              onMouseUp={() =>
                updateParams({ maxMoq: moqDraft < 100 ? String(moqDraft) : null })
              }
              onTouchEnd={() =>
                updateParams({ maxMoq: moqDraft < 100 ? String(moqDraft) : null })
              }
              className="w-full accent-amber-600"
            />
          </div>
        )}
      </div>

      {/* Department */}
      {!categorySlug && (
        <FilterSection
          title="Department"
          defaultOpen
          activeCount={currentCategory ? 1 : 0}
        >
          <div className="grid grid-cols-2 gap-1.5">
            {[
              { slug: "", label: "All", count: products.length },
              { slug: "men", label: "Men", count: facets.deptCounts.men },
              { slug: "women", label: "Women", count: facets.deptCounts.women },
              { slug: "kids", label: "Kids", count: facets.deptCounts.kids },
            ].map((dept) => {
              const active = currentCategory.toLowerCase() === dept.slug;
              const disabled = dept.slug !== "" && products.length > 0 && dept.count === 0;
              return (
                <button
                  key={dept.label}
                  type="button"
                  disabled={disabled}
                  onClick={() => updateParams({ category: dept.slug || null })}
                  className={`h-9 !rounded-[6px] border px-2.5 text-xs font-semibold transition-all flex items-center justify-between ${
                    active
                      ? "border-[var(--sf-tab-active-bg)] bg-[var(--sf-tab-active-bg)] text-[var(--sf-tab-active-text)] shadow-xs dark:border-white dark:bg-white dark:text-zinc-950"
                      : disabled
                      ? "border-zinc-100 text-zinc-300 cursor-not-allowed dark:border-zinc-800 dark:text-zinc-700"
                      : "border-[var(--sf-border)] bg-[var(--sf-surface-bg)] text-[var(--sf-subtitle)] hover:border-zinc-400 hover:bg-zinc-50/80 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
                  }`}
                >
                  <span>{dept.label}</span>
                  {products.length > 0 && (
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-medium tabular-nums ${
                        active
                          ? "bg-white/15 text-white dark:bg-zinc-900/15 dark:text-zinc-950"
                          : "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400"
                      }`}
                    >
                      {dept.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </FilterSection>
      )}

      {/* Category */}
      {resolvedCategories.length > 0 && (
        <FilterSection
          title="Category"
          defaultOpen={resolvedCategories.length <= 8}
          activeCount={currentSubs.length}
        >
          <div className="space-y-2">
            {resolvedCategories.length > 10 && (
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  value={catQuery}
                  onChange={(e) => setCatQuery(e.target.value)}
                  placeholder="Filter categories..."
                  className="h-8 w-full rounded-lg border border-zinc-200 bg-white pl-8 pr-2.5 text-xs dark:border-zinc-700 dark:bg-zinc-950"
                />
              </div>
            )}

            <div className="space-y-0.5">
              {visibleCategories.map((cat) => {
                const checked = currentSubs.some(
                  (s) => s.toLowerCase() === cat.toLowerCase()
                );
                const count = facets.catCounts[cat] || 0;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() =>
                      toggleMultiParam("subCategory", currentSubs, cat)
                    }
                    className={`flex w-full cursor-pointer items-center justify-between gap-2 !rounded-[6px] px-2 py-1.5 -mx-2 text-left text-xs transition-colors ${
                      checked
                        ? "bg-zinc-100/90 text-zinc-950 font-semibold dark:bg-zinc-800/80 dark:text-white"
                        : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800/40 dark:hover:text-white"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors ${
                          checked
                            ? "border-zinc-950 bg-zinc-950 text-white dark:border-amber-500 dark:bg-amber-500 dark:text-zinc-950"
                            : "border-zinc-300 bg-white dark:border-zinc-600 dark:bg-zinc-900"
                        }`}
                      >
                        {checked && <Check className="h-3 w-3 stroke-[2.5]" />}
                      </span>
                      <span className="truncate">{cat}</span>
                    </span>
                    {products.length > 0 && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-medium tabular-nums ${
                          checked
                            ? "bg-white text-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                            : "text-zinc-400"
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {filteredCategories.length > 6 && (
              <button
                type="button"
                onClick={() => setShowAllCats((p) => !p)}
                className="text-[11px] font-semibold text-amber-700 hover:underline dark:text-amber-400"
              >
                {showAllCats
                  ? "Show less"
                  : `Show more (${filteredCategories.length - 6})`}
              </button>
            )}
          </div>
        </FilterSection>
      )}

      {/* Size */}
      <FilterSection
        title="Size"
        defaultOpen
        activeCount={currentSizes.length}
      >
        <div className="space-y-2.5">
          <div className="grid grid-cols-4 gap-1.5">
            {STANDARD_SIZES.map((sz) => {
              const active = currentSizes.some(
                (s) => s.toLowerCase() === sz.toLowerCase()
              );
              const count = facets.sizeCounts[sz] || 0;
              const unavailable = products.length > 0 && count === 0;

              return (
                <button
                  key={sz}
                  type="button"
                  disabled={unavailable}
                  onClick={() => toggleMultiParam("size", currentSizes, sz)}
                  aria-pressed={active}
                  className={`h-9 !rounded-[6px] border text-xs font-semibold transition-all ${
                    active
                      ? "border-zinc-950 bg-zinc-950 text-white shadow-xs dark:border-white dark:bg-white dark:text-zinc-950"
                      : unavailable
                      ? "border-zinc-100 bg-zinc-50/70 text-zinc-300 line-through cursor-not-allowed dark:border-zinc-800 dark:bg-zinc-900/40 dark:text-zinc-700"
                      : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                  }`}
                >
                  {sz}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => setSizeGuideOpen(true)}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 hover:underline dark:text-amber-400"
          >
            <Ruler className="h-3 w-3" />
            Size guide
          </button>
        </div>
      </FilterSection>

      {/* Color */}
      <FilterSection
        title="Color"
        defaultOpen
        activeCount={currentColors.length}
      >
        <div className="grid grid-cols-6 gap-2">
          {STANDARD_COLORS.map((col) => {
            const active = currentColors.some(
              (c) => c.toLowerCase() === col.name.toLowerCase()
            );
            const light = isLightHex(col.hex);
            return (
              <button
                key={col.name}
                type="button"
                onClick={() => toggleMultiParam("color", currentColors, col.name)}
                title={col.name}
                aria-label={`Filter by ${col.name}`}
                aria-pressed={active}
                className={`relative flex h-8 w-8 items-center justify-center rounded-full border transition-transform hover:scale-110 ${
                  active
                    ? "ring-2 ring-zinc-950 ring-offset-2 dark:ring-white dark:ring-offset-zinc-900"
                    : light
                    ? "border-zinc-300 dark:border-zinc-600"
                    : "border-black/15"
                }`}
                style={{ backgroundColor: col.hex }}
              >
                {active && (
                  <Check
                    className={`h-3.5 w-3.5 ${light ? "text-zinc-900" : "text-white"}`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </FilterSection>

      {/* Price Range */}
      <FilterSection
        title="Price (BDT)"
        defaultOpen
        activeCount={hasPriceFilter ? 1 : 0}
      >
        <div className="space-y-3">
          <PriceRangeSlider
            minBound={0}
            maxBound={10000}
            minVal={minPriceDraft}
            maxVal={maxPriceDraft}
            onChange={(min, max) => {
              setMinPriceDraft(min);
              setMaxPriceDraft(max);
            }}
          />

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <div className="relative rounded-[5px] border border-zinc-200 bg-white dark:border-zinc-700 dark:bg-zinc-950 focus-within:border-zinc-900 dark:focus-within:border-white transition-colors">
              <label className="absolute -top-2 left-2 bg-white dark:bg-zinc-900 px-1 !text-[10px] font-semibold !text-zinc-400">
                Min
              </label>
              <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-zinc-400">
                ৳
              </span>
              <input
                type="number"
                min={0}
                max={maxPriceDraft}
                value={minPriceDraft}
                onChange={(e) =>
                  setMinPriceDraft(
                    Math.min(maxPriceDraft, Math.max(0, Number(e.target.value) || 0))
                  )
                }
                aria-label="Minimum price in BDT"
                className="h-9 w-full !bg-transparent !border-0 !ring-0 pl-6 pr-2 text-xs font-semibold tabular-nums text-zinc-900 dark:text-white focus:!outline-none"
              />
            </div>
            <div className="relative rounded-[5px] border border-zinc-200 bg-white dark:border-zinc-700 dark:bg-zinc-950 focus-within:border-zinc-900 dark:focus-within:border-white transition-colors">
              <label className="absolute -top-2 left-2 bg-white dark:bg-zinc-900 px-1 !text-[10px] font-semibold !text-zinc-400">
                Max
              </label>
              <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-zinc-400">
                ৳
              </span>
              <input
                type="number"
                min={minPriceDraft}
                max={100000}
                value={maxPriceDraft}
                onChange={(e) =>
                  setMaxPriceDraft(
                    Math.max(minPriceDraft, Number(e.target.value) || 0)
                  )
                }
                aria-label="Maximum price in BDT"
                className="h-9 w-full !bg-transparent !border-0 !ring-0 pl-6 pr-2 text-xs font-semibold tabular-nums text-zinc-900 dark:text-white focus:!outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {PRICE_PRESETS.map((preset) => {
              const active =
                minPriceDraft === preset.min && maxPriceDraft === preset.max;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setMinPriceDraft(preset.min);
                    setMaxPriceDraft(preset.max);
                  }}
                  className={`!rounded-[6px] border px-2 py-1.5 text-[11px] font-medium transition-colors text-center ${
                    active
                      ? "border-zinc-950 bg-zinc-950 text-white dark:border-white dark:bg-white dark:text-zinc-950"
                      : "border-zinc-200 bg-zinc-50/70 text-zinc-600 hover:border-zinc-400 hover:bg-white dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>
      </FilterSection>

      {/* Availability */}
      <FilterSection
        title="Availability"
        activeCount={(currentInStock ? 1 : 0) + (currentOnSale ? 1 : 0) + (currentNew ? 1 : 0)}
      >
        <div className="space-y-0.5 text-xs">
          {[
            { label: "In stock only", checked: currentInStock, key: "inStock" },
            { label: "On sale", checked: currentOnSale, key: "onSale" },
            { label: "New arrivals", checked: currentNew, key: "isNewArrival" },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() =>
                updateParams({ [item.key]: !item.checked ? "true" : null })
              }
              className={`flex w-full cursor-pointer items-center gap-2.5 !rounded-[6px] px-2 py-1.5 -mx-2 text-left transition-colors ${
                item.checked
                  ? "bg-zinc-100/90 text-zinc-950 font-semibold dark:bg-zinc-800/80 dark:text-white"
                  : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800/40 dark:hover:text-white"
              }`}
            >
              <span
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors ${
                  item.checked
                    ? "border-zinc-950 bg-zinc-950 text-white dark:border-amber-500 dark:bg-amber-500 dark:text-zinc-950"
                    : "border-zinc-300 bg-white dark:border-zinc-600 dark:bg-zinc-900"
                }`}
              >
                {item.checked && <Check className="h-3 w-3 stroke-[2.5]" />}
              </span>
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </FilterSection>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Scrollable Sidebar */}
      <aside
        aria-label="Product filters"
        className="hidden lg:block sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto rounded-2xl border border-zinc-200/80 bg-white/95 backdrop-blur-sm p-5 shadow-[0_4px_24px_-8px_rgba(0,0,0,0.06)] dark:border-zinc-800 dark:bg-zinc-900/95 [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-zinc-200 dark:[&::-webkit-scrollbar-thumb]:bg-zinc-700"
      >
        {filterBody}
      </aside>

      {/* Mobile Sticky Filter & Sort Bar */}
      <div className="lg:hidden sticky top-16 z-30 flex items-center gap-2 bg-white/95 backdrop-blur py-2.5 border-b border-zinc-200 dark:bg-zinc-950/95 dark:border-zinc-800">
        <button
          type="button"
          onClick={() => setMobileDrawerOpen(true)}
          className="flex-1 inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white text-xs font-bold text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-white"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>Filter {activeCount > 0 ? `(${activeCount})` : ""}</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileSortOpen(true)}
          className="flex-1 inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white text-xs font-bold text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-white"
        >
          <ArrowUpDown className="h-3.5 w-3.5" />
          <span>
            {SORT_OPTIONS.find((o) => o.value === currentSort)?.label || "Sort"}
          </span>
        </button>
      </div>

      {/* Mobile Full-Screen Filter Drawer */}
      {mobileDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Filters"
          className="fixed inset-0 z-50 flex flex-col bg-white dark:bg-zinc-950 lg:hidden"
        >
          <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3.5 dark:border-zinc-800">
            <span className="text-sm font-bold">
              Filters {activeCount > 0 ? `(${activeCount})` : ""}
            </span>
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(false)}
              className="rounded-full p-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-900"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-4">{filterBody}</div>
          <div className="flex items-center gap-3 border-t border-zinc-200 p-4 dark:border-zinc-800">
            <button
              type="button"
              onClick={handleReset}
              className="h-11 rounded-xl border border-zinc-200 px-5 text-xs font-bold dark:border-zinc-700"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(false)}
              className="flex-1 h-11 rounded-xl bg-zinc-950 text-xs font-bold uppercase tracking-wider text-white dark:bg-white dark:text-zinc-950"
            >
              Show {totalResults ?? products.length} results
            </button>
          </div>
        </div>
      )}

      {/* Mobile Sort Sheet */}
      {mobileSortOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Sort products"
          className="fixed inset-0 z-50 flex items-end bg-black/50 lg:hidden"
          onClick={() => setMobileSortOpen(false)}
        >
          <div
            className="w-full rounded-t-2xl bg-white p-5 space-y-2 dark:bg-zinc-900"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-xs font-bold uppercase tracking-wider text-zinc-400 pb-2">
              Sort By
            </p>
            {SORT_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  updateParams({ sort: opt.value });
                  setMobileSortOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-3 text-xs font-semibold ${
                  currentSort === opt.value
                    ? "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950"
                    : "text-zinc-700 hover:bg-zinc-50 dark:text-zinc-200 dark:hover:bg-zinc-800"
                }`}
              >
                <span>{opt.label}</span>
                {currentSort === opt.value && <Check className="h-4 w-4" />}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Size Guide Drawer */}
      <SizeGuideDrawer
        open={sizeGuideOpen}
        onClose={() => setSizeGuideOpen(false)}
        category={currentCategory || "Apparel"}
        availableSizes={[...STANDARD_SIZES]}
      />
    </>
  );
}
