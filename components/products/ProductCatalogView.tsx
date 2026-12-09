"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import ProductCard from "@/components/products/ProductCard";
import ProductFilters from "@/components/products/ProductFilters";
import { ModernSelect } from "@/components/ui/ModernSelect";
import { AppliedChip, AppliedFilterChips } from "@/components/products/plp/FilterPrimitives";
import { IProduct } from "@/types";
import {
  ArrowLeft,
  ArrowRight,
  LayoutGrid,
  Grid3X3,
  List,
  SearchX,
  Loader2,
  Infinity as InfinityIcon,
  Hash,
} from "lucide-react";

interface ProductCatalogViewProps {
  title: string;
  subtitle: string;
  categorySlug?: string;
  subCategories?: readonly string[] | string[];
  products: IProduct[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  searchParams: Record<string, string | undefined>;
}

export default function ProductCatalogView({
  title,
  subtitle,
  categorySlug,
  subCategories = [],
  products,
  pagination,
  searchParams,
}: ProductCatalogViewProps) {
  const router = useRouter();
  const pathname = usePathname();
  const clientSearchParams = useSearchParams();
  const [density, setDensity] = useState<"default" | "large" | "list">("default");
  const [paginationMode, setPaginationMode] = useState<"scroll" | "pages">("scroll");
  const [loadedProducts, setLoadedProducts] = useState<IProduct[]>(products);
  const [scrollPage, setScrollPage] = useState<number>(pagination.page);
  const [loadingMore, setLoadingMore] = useState(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setLoadedProducts(products);
    setScrollPage(pagination.page);
  }, [products, pagination.page]);

  const loadMoreProducts = useCallback(async () => {
    if (loadingMore || scrollPage >= pagination.totalPages) return;
    setLoadingMore(true);
    try {
      const nextPage = scrollPage + 1;
      const params = new URLSearchParams();
      Object.entries(searchParams).forEach(([k, v]) => {
        if (v && k !== "page") params.set(k, v);
      });
      if (categorySlug && !params.get("category")) {
        params.set("category", categorySlug);
      }
      params.set("page", String(nextPage));
      params.set("limit", String(pagination.limit));

      const res = await fetch(`/api/shop/products?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        const incoming: IProduct[] = Array.isArray(data.products) ? data.products : [];
        setLoadedProducts((prev) => {
          const existingIds = new Set(prev.map((p) => String(p._id)));
          const unique = incoming.filter((p) => !existingIds.has(String(p._id)));
          return [...prev, ...unique];
        });
        setScrollPage(nextPage);
      }
    } catch {
      // Keep existing products gracefully
    } finally {
      setLoadingMore(false);
    }
  }, [loadingMore, scrollPage, pagination.totalPages, pagination.limit, searchParams, categorySlug]);

  useEffect(() => {
    if (paginationMode !== "scroll" || scrollPage >= pagination.totalPages) return;
    const el = sentinelRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          loadMoreProducts();
        }
      },
      { rootMargin: "200px 0px", threshold: 0.01 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [paginationMode, scrollPage, pagination.totalPages, loadMoreProducts]);

  const isBulkFilter = searchParams.isBulkAvailable === "true";
  const currentSort = searchParams.sort || "newest";

  const updateParams = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(
      clientSearchParams ? clientSearchParams.toString() : ""
    );
    Object.entries(updates).forEach(([k, v]) => {
      if (v === null || v === "") params.delete(k);
      else params.set(k, v);
    });
    params.set("page", "1");
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname || "/shop");
  };

  const removeMultiValue = (key: string, valueToRemove: string) => {
    const current = (searchParams[key] || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const next = current.filter(
      (v) => v.toLowerCase() !== valueToRemove.toLowerCase()
    );
    updateParams({ [key]: next.length > 0 ? next.join(",") : null });
  };

  const appliedChips: AppliedChip[] = [];
  if (!categorySlug && searchParams.category) {
    appliedChips.push({
      key: "category",
      label: `Dept: ${searchParams.category}`,
      onRemove: () => updateParams({ category: null }),
    });
  }
  if (searchParams.subCategory) {
    searchParams.subCategory
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .forEach((sub) => {
        appliedChips.push({
          key: `sub-${sub}`,
          label: sub,
          onRemove: () => removeMultiValue("subCategory", sub),
        });
      });
  }
  if (searchParams.size) {
    searchParams.size
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .forEach((sz) => {
        appliedChips.push({
          key: `sz-${sz}`,
          label: `Size ${sz}`,
          onRemove: () => removeMultiValue("size", sz),
        });
      });
  }
  if (searchParams.color) {
    searchParams.color
      .split(",")
      .map((c) => c.trim())
      .filter(Boolean)
      .forEach((col) => {
        appliedChips.push({
          key: `col-${col}`,
          label: col,
          onRemove: () => removeMultiValue("color", col),
        });
      });
  }
  if (searchParams.minPrice || searchParams.maxPrice) {
    appliedChips.push({
      key: "price",
      label: `৳${searchParams.minPrice || 0} – ৳${searchParams.maxPrice || "10,000+"}`,
      onRemove: () => updateParams({ minPrice: null, maxPrice: null }),
    });
  }
  if (isBulkFilter) {
    appliedChips.push({
      key: "bulk",
      label: "Wholesale / MOQ",
      onRemove: () => updateParams({ isBulkAvailable: null, maxMoq: null }),
    });
  }
  if (searchParams.inStock === "true") {
    appliedChips.push({
      key: "inStock",
      label: "In Stock",
      onRemove: () => updateParams({ inStock: null }),
    });
  }
  if (searchParams.onSale === "true") {
    appliedChips.push({
      key: "onSale",
      label: "On Sale",
      onRemove: () => updateParams({ onSale: null }),
    });
  }
  if (searchParams.isNewArrival === "true") {
    appliedChips.push({
      key: "new",
      label: "New Arrivals",
      onRemove: () => updateParams({ isNewArrival: null }),
    });
  }

  const clearAll = () => {
    router.push(categorySlug ? `/${categorySlug}` : "/shop");
  };

  const buildPageUrl = (newPage: number) => {
    const params = new URLSearchParams();
    Object.entries(searchParams).forEach(([k, v]) => {
      if (v && k !== "page") params.set(k, v);
    });
    params.set("page", newPage.toString());
    return `?${params.toString()}`;
  };

  return (
    <div className="sf-container py-6 sm:py-8 space-y-6">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-[var(--sf-border)] dark:border-zinc-800">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-[var(--sf-title)] dark:text-white">
            {title}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[var(--sf-subtitle)] dark:text-zinc-400">
            {subtitle}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* Pagination Mode Switcher (Default: Scroll | Clickable Pages) */}
          <div
            role="group"
            aria-label="Pagination mode"
            className="inline-flex rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface-bg)] p-0.5 dark:border-zinc-800 dark:bg-zinc-900"
          >
            <button
              type="button"
              onClick={() => setPaginationMode("scroll")}
              title="Infinite Scroll"
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                paginationMode === "scroll"
                  ? "bg-[var(--sf-tab-active-bg)] text-[var(--sf-tab-active-text)]"
                  : "text-[var(--sf-subtitle)] hover:text-[var(--sf-title)]"
              }`}
            >
              <InfinityIcon className="h-3.5 w-3.5" />
              <span>Scroll</span>
            </button>
            <button
              type="button"
              onClick={() => setPaginationMode("pages")}
              title="Page Numbers"
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                paginationMode === "pages"
                  ? "bg-[var(--sf-tab-active-bg)] text-[var(--sf-tab-active-text)]"
                  : "text-[var(--sf-subtitle)] hover:text-[var(--sf-title)]"
              }`}
            >
              <Hash className="h-3.5 w-3.5" />
              <span>Pages</span>
            </button>
          </div>

          <p
            aria-live="polite"
            className="text-xs font-semibold text-[var(--sf-subtitle)] dark:text-zinc-300 tabular-nums"
          >
            {pagination.total} {pagination.total === 1 ? "result" : "results"}
          </p>
        </div>
      </div>

      {/* Main Grid with Sticky Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] xl:grid-cols-[280px_1fr] gap-6 xl:gap-8 items-start">
        <ProductFilters
          categorySlug={categorySlug}
          subCategories={subCategories}
          products={products}
          totalResults={pagination.total}
        />

        <div className="space-y-5 min-w-0">
          {/* Desktop Toolbar: Applied Chips + Sort + Density */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex-1 min-w-0">
              <AppliedFilterChips chips={appliedChips} onClearAll={clearAll} />
            </div>

            <div className="hidden lg:flex items-center gap-2.5 shrink-0">
              <ModernSelect
                value={currentSort}
                onChange={(val) => updateParams({ sort: val })}
                ariaLabel="Sort products"
                align="right"
                triggerClassName="h-9"
                options={[
                  { value: "newest", label: "Sort: Newest Arrivals" },
                  { value: "price_asc", label: "Price: Low to High" },
                  { value: "price_desc", label: "Price: High to Low" },
                  { value: "popular", label: "Most Popular" },
                ]}
              />

              <div className="inline-flex rounded-xl border border-zinc-200 bg-white p-0.5 dark:border-zinc-800 dark:bg-zinc-900">
                <button
                  type="button"
                  onClick={() => setDensity("default")}
                  title="4-column grid"
                  aria-label="4-column grid"
                  className={`rounded-lg p-1.5 ${
                    density === "default"
                      ? "bg-[var(--sf-tab-active-bg)] text-[var(--sf-tab-active-text)] dark:bg-white dark:text-zinc-950"
                      : "text-zinc-400 hover:text-zinc-700"
                  }`}
                >
                  <Grid3X3 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDensity("large")}
                  title="3-column large grid"
                  aria-label="3-column large grid"
                  className={`rounded-lg p-1.5 ${
                    density === "large"
                      ? "bg-[var(--sf-tab-active-bg)] text-[var(--sf-tab-active-text)] dark:bg-white dark:text-zinc-950"
                      : "text-zinc-400 hover:text-zinc-700"
                  }`}
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDensity("list")}
                  title="List view"
                  aria-label="List view"
                  className={`rounded-lg p-1.5 ${
                    density === "list"
                      ? "bg-[var(--sf-tab-active-bg)] text-[var(--sf-tab-active-text)] dark:bg-white dark:text-zinc-950"
                      : "text-zinc-400 hover:text-zinc-700"
                  }`}
                >
                  <List className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Results or Empty Result Guard */}
          {products.length === 0 ? (
            <div className="rounded-2xl border border-zinc-200 bg-zinc-50/70 p-10 text-center space-y-4 dark:border-zinc-800 dark:bg-zinc-900/50">
              <SearchX className="mx-auto h-10 w-10 text-zinc-400" />
              <div className="space-y-1">
                <p className="font-serif text-lg font-bold text-zinc-900 dark:text-zinc-100">
                  No matches found
                </p>
                <p className="text-xs text-zinc-500 max-w-md mx-auto">
                  Try removing one of your active filters below or clearing all filters.
                </p>
              </div>

              {appliedChips.length > 0 && (
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  {appliedChips.slice(0, 3).map((c) => (
                    <button
                      key={c.key}
                      type="button"
                      onClick={c.onRemove}
                      className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
                    >
                      Remove {c.label} ×
                    </button>
                  ))}
                </div>
              )}

              <div>
                <button
                  type="button"
                  onClick={clearAll}
                  className="inline-flex h-10 items-center rounded-xl bg-zinc-950 px-5 text-xs font-bold uppercase tracking-wider text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950"
                >
                  Clear All Filters
                </button>
              </div>
            </div>
          ) : (
            <>
              <div
                className={
                  density === "list"
                    ? "grid grid-cols-1 gap-4"
                    : density === "large"
                    ? "grid grid-cols-2 md:grid-cols-3 gap-5 sm:gap-6"
                    : "grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5 xl:gap-6"
                }
              >
                {(paginationMode === "scroll" ? loadedProducts : products).map((product, idx) => (
                  <ProductCard
                    key={product._id}
                    product={product}
                    priority={idx < 4}
                    variant={
                      isBulkFilter
                        ? "wholesale"
                        : density === "list"
                        ? "list"
                        : "default"
                    }
                  />
                ))}
              </div>

              {/* Dual Pagination: Infinite Scroll (Default) or Page Numbers */}
              {pagination.totalPages > 1 && paginationMode === "scroll" && (
                <div ref={sentinelRef} className="pt-8 flex flex-col items-center justify-center gap-2">
                  {scrollPage < pagination.totalPages ? (
                    <button
                      type="button"
                      onClick={loadMoreProducts}
                      disabled={loadingMore}
                      className="inline-flex items-center gap-2 rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface-bg)] px-5 py-2.5 text-xs font-semibold text-[var(--sf-title)] hover:border-[var(--sf-accent)] transition"
                    >
                      {loadingMore ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          Loading more products...
                        </>
                      ) : (
                        <>
                          Showing {loadedProducts.length} of {pagination.total} &bull; Load More
                        </>
                      )}
                    </button>
                  ) : (
                    <p className="text-xs text-[var(--sf-subtitle)]">
                      All {pagination.total} products loaded
                    </p>
                  )}
                </div>
              )}

              {pagination.totalPages > 1 && paginationMode === "pages" && (
                <div className="pt-8 border-t border-[var(--sf-border)] dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
                  <Link
                    href={pagination.page > 1 ? buildPageUrl(pagination.page - 1) : "#"}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-xl border ${
                      pagination.page > 1
                        ? "border-[var(--sf-border)] bg-[var(--sf-surface-bg)] text-[var(--sf-title)] hover:border-[var(--sf-accent)] dark:border-zinc-700 dark:hover:bg-zinc-800"
                        : "border-transparent text-zinc-400 pointer-events-none opacity-50"
                    }`}
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> Previous
                  </Link>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((p) => (
                      <Link
                        key={p}
                        href={buildPageUrl(p)}
                        className={`inline-flex h-9 min-w-[36px] items-center justify-center rounded-lg border px-2.5 text-xs font-bold tabular-nums transition ${
                          p === pagination.page
                            ? "border-[var(--sf-tab-active-bg)] bg-[var(--sf-tab-active-bg)] text-[var(--sf-tab-active-text)]"
                            : "border-[var(--sf-border)] bg-[var(--sf-surface-bg)] text-[var(--sf-title)] hover:border-[var(--sf-accent)]"
                        }`}
                      >
                        {p}
                      </Link>
                    ))}
                  </div>

                  <Link
                    href={
                      pagination.page < pagination.totalPages
                        ? buildPageUrl(pagination.page + 1)
                        : "#"
                    }
                    className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-xl border ${
                      pagination.page < pagination.totalPages
                        ? "border-[var(--sf-border)] bg-[var(--sf-surface-bg)] text-[var(--sf-title)] hover:border-[var(--sf-accent)] dark:border-zinc-700 dark:hover:bg-zinc-800"
                        : "border-transparent text-zinc-400 pointer-events-none opacity-50"
                    }`}
                  >
                    Next <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
