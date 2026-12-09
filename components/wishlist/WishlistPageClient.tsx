"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useWishlistStore } from "@/store/useWishlistStore";
import { useCartStore } from "@/store/useCartStore";
import ProductCard from "@/components/products/ProductCard";
import { ModernSelect } from "@/components/ui/ModernSelect";
import { formatBDT } from "@/components/products/pdp/formatBDT";
import { WishlistCard } from "./WishlistCard";
import {
  ShareDialog,
  SelectionActionBar,
  WishlistEmptyState,
  WishlistSkeletonGrid,
} from "./WishlistModals";
import { IProduct } from "@/types";
import {
  ChevronRight,
  Share2,
  ShoppingBag,
  ArrowRight,
  Search,
  LayoutGrid,
  List,
  Building2,
  Cloud,
  RefreshCw,
  Undo2,
  X,
  CheckSquare,
  Award,
  Truck,
  ShieldCheck,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";

const COLLECTIONS = ["Summer picks", "Gift ideas", "Work wear"];
const MEMORY_STORAGE_KEY = "aura_wishlist_meta_v1";

interface WishlistMetaMap {
  collections: Record<string, string>;
  colors: Record<string, string>;
  sizes: Record<string, string>;
}

export default function WishlistPageClient({
  backToAccount = false,
}: {
  backToAccount?: boolean;
}) {
  const router = useRouter();
  const { data: session, status } = useSession();
  const isAuthenticated = Boolean(session?.user);

  const guestIds = useWishlistStore((s) => s.guestIds);
  const authIds = useWishlistStore((s) => s.authIds);
  const authProducts = useWishlistStore((s) => s.authProducts);
  const removeItem = useWishlistStore((s) => s.removeItem);
  const toggleItem = useWishlistStore((s) => s.toggleItem);
  const addCartItem = useCartStore((s) => s.addItem);

  const [mounted, setMounted] = useState(false);
  const [products, setProducts] = useState<IProduct[]>([]);
  const [recommendations, setRecommendations] = useState<IProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncError, setSyncError] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<
    "recent" | "price_asc" | "price_desc" | "discount" | "brand"
  >("recent");
  const [activeFilter, setActiveFilter] = useState<
    | "all"
    | "in_stock"
    | "on_sale"
    | "low_stock"
    | "wholesale"
    | "men"
    | "women"
    | "kids"
  >("all");
  const [activeCollection, setActiveCollection] = useState<string>("All");
  const [viewMode, setViewMode] = useState<"grid" | "compact">("grid");
  const [wholesaleView, setWholesaleView] = useState(false);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [selectionModeMobile, setSelectionModeMobile] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState(20);

  const [meta, setMeta] = useState<WishlistMetaMap>({
    collections: {},
    colors: {},
    sizes: {},
  });

  const [undoProduct, setUndoProduct] = useState<IProduct | null>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setMounted(true);
    try {
      const raw = localStorage.getItem(MEMORY_STORAGE_KEY);
      if (raw) setMeta(JSON.parse(raw));
    } catch {
      // Ignore
    }
  }, []);

  const persistMeta = (next: WishlistMetaMap) => {
    setMeta(next);
    try {
      localStorage.setItem(MEMORY_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  };

  const activeIds = mounted ? (isAuthenticated ? authIds : guestIds) : [];

  const loadWishlist = async () => {
    if (!mounted || status === "loading") return;
    setSyncError(false);

    if (isAuthenticated) {
      if (authProducts.length > 0 && authProducts.length === authIds.length) {
        setProducts(authProducts);
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const res = await fetch("/api/wishlist");
        if (!res.ok) throw new Error("Failed to sync");
        const data = await res.json();
        setProducts(data.wishlist || []);
      } catch {
        setSyncError(true);
      } finally {
        setLoading(false);
      }
    } else {
      if (guestIds.length === 0) {
        setProducts([]);
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const res = await fetch(
          `/api/wishlist?ids=${encodeURIComponent(guestIds.join(","))}`
        );
        if (!res.ok) throw new Error("Failed to load");
        const data = await res.json();
        setProducts(data.wishlist || []);
      } catch {
        setSyncError(true);
      } finally {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    loadWishlist();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, status, isAuthenticated, guestIds, authIds, authProducts]);

  // Fetch recommendations
  useEffect(() => {
    fetch("/api/products?limit=5")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.products) setRecommendations(data.products);
      })
      .catch(() => {});
  }, []);

  const visibleBaseProducts = useMemo(
    () => products.filter((p) => activeIds.includes(String(p._id))),
    [products, activeIds]
  );

  const getProductTotalStock = (p: any): number => {
    if (Array.isArray(p.variants) && p.variants.length > 0) {
      return p.variants.reduce((sum: number, v: any) => sum + (Number(v.stock) || 0), 0);
    }
    return p.stock ?? 50;
  };

  const getEffectivePrice = (p: IProduct): number => {
    if (p.salePrice && p.salePrice > 0) return p.salePrice;
    if (p.discountPrice && p.discountPrice > 0) return p.discountPrice;
    return p.basePrice || p.price || 0;
  };

  // Summary strip stats
  const summaryStats = useMemo(() => {
    const totalValue = visibleBaseProducts.reduce(
      (sum, p) => sum + getEffectivePrice(p),
      0
    );
    const priceDrops = visibleBaseProducts.filter((p) => {
      const base = Number(p.basePrice || p.price || 0);
      const eff = getEffectivePrice(p);
      return base > eff && eff > 0;
    }).length;
    const lowStock = visibleBaseProducts.filter((p) => {
      const st = getProductTotalStock(p);
      return st > 0 && st <= 5;
    }).length;
    return { totalValue, priceDrops, lowStock };
  }, [visibleBaseProducts]);

  // Filter + Sort
  const filteredProducts = useMemo(() => {
    let list = [...visibleBaseProducts];

    if (activeCollection !== "All") {
      list = list.filter(
        (p) => meta.collections[String(p._id)] === activeCollection
      );
    }

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          (p.brand || "").toLowerCase().includes(q) ||
          (p.category || "").toLowerCase().includes(q)
      );
    }

    if (activeFilter === "in_stock") {
      list = list.filter((p) => getProductTotalStock(p) > 0);
    } else if (activeFilter === "on_sale") {
      list = list.filter((p) => {
        const base = Number(p.basePrice || p.price || 0);
        return base > getEffectivePrice(p);
      });
    } else if (activeFilter === "low_stock") {
      list = list.filter((p) => {
        const st = getProductTotalStock(p);
        return st > 0 && st <= 5;
      });
    } else if (activeFilter === "wholesale") {
      list = list.filter((p) => Boolean(p.isBulkAvailable));
    } else if (
      activeFilter === "men" ||
      activeFilter === "women" ||
      activeFilter === "kids"
    ) {
      list = list.filter(
        (p) => (p.category || "").toLowerCase() === activeFilter
      );
    }

    if (sortBy === "price_asc") {
      list.sort((a, b) => getEffectivePrice(a) - getEffectivePrice(b));
    } else if (sortBy === "price_desc") {
      list.sort((a, b) => getEffectivePrice(b) - getEffectivePrice(a));
    } else if (sortBy === "discount") {
      list.sort((a, b) => {
        const da = (a.basePrice || a.price || 0) - getEffectivePrice(a);
        const db = (b.basePrice || b.price || 0) - getEffectivePrice(b);
        return db - da;
      });
    } else if (sortBy === "brand") {
      list.sort((a, b) => (a.brand || "").localeCompare(b.brand || ""));
    }

    return list;
  }, [
    visibleBaseProducts,
    activeCollection,
    meta.collections,
    searchQuery,
    activeFilter,
    sortBy,
  ]);

  const paginatedProducts = filteredProducts.slice(0, visibleLimit);

  const handleRemoveWithUndo = async (product: IProduct) => {
    await removeItem(String(product._id), isAuthenticated);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(String(product._id));
      return next;
    });
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    setUndoProduct(product);
    undoTimerRef.current = setTimeout(() => setUndoProduct(null), 5000);
  };

  const handleUndoRemove = async () => {
    if (!undoProduct) return;
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    await toggleItem(String(undoProduct._id), isAuthenticated);
    setUndoProduct(null);
    toast.success("Restored to wishlist");
  };

  const handleMoveToBag = (
    product: IProduct,
    colorName: string,
    sizeName: string,
    qty = 1,
    unitPrice?: number
  ) => {
    if (sizeName === "Notify") {
      toast.success("We'll notify you when this item is restocked");
      return;
    }
    const price = unitPrice ?? getEffectivePrice(product);
    addCartItem({
      productId: product._id,
      title: product.title,
      slug: product.slug,
      image: product.images?.[0] || "/placeholder.jpg",
      basePrice: price,
      quantity: qty,
      size: sizeName,
      color: colorName,
      moq: product.moq || 1,
      bulkPricing: product.bulkPricing || [],
      isBulkAvailable: product.isBulkAvailable || false,
    });
    toast.success(`Moved ${product.title} (${sizeName}) to bag`);
  };

  const handleAddAllAvailable = () => {
    const available = visibleBaseProducts.filter((p) => getProductTotalStock(p) > 0);
    if (available.length === 0) {
      toast.error("No in-stock items to add");
      return;
    }
    available.forEach((p) => {
      const col =
        meta.colors[String(p._id)] ||
        (typeof p.colors?.[0] === "string"
          ? p.colors[0]
          : (p.colors?.[0] as any)?.name) ||
        "Standard";
      const sz =
        meta.sizes[String(p._id)] ||
        (typeof p.sizes?.[0] === "string"
          ? p.sizes[0]
          : (p.sizes?.[0] as any)?.name) ||
        "M";
      addCartItem({
        productId: p._id,
        title: p.title,
        slug: p.slug,
        image: p.images?.[0] || "/placeholder.jpg",
        basePrice: getEffectivePrice(p),
        quantity: 1,
        size: sz,
        color: col,
        moq: p.moq || 1,
        bulkPricing: p.bulkPricing || [],
        isBulkAvailable: p.isBulkAvailable || false,
      });
    });
    toast.success(`Added ${available.length} available items to your bag`);
  };

  return (
    <div className="max-w-[1400px] mx-auto px-4 md:px-8 xl:px-12 py-6 lg:py-10 space-y-8">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400"
      >
        <Link href="/" className="hover:text-zinc-950 dark:hover:text-white">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        {backToAccount && (
          <>
            <Link href="/account" className="hover:text-zinc-950 dark:hover:text-white">
              Account
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
          </>
        )}
        <span className="font-medium text-zinc-900 dark:text-zinc-100">Wishlist</span>
      </nav>

      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-zinc-200 dark:border-zinc-800">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-white">
              Saved Wishlist
            </h1>
            <span className="inline-flex h-6 min-w-[24px] items-center justify-center rounded-full bg-zinc-950 px-2.5 text-xs font-bold text-white dark:bg-amber-600">
              {visibleBaseProducts.length}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
            <span className="inline-flex items-center gap-1.5">
              <Cloud className="h-3.5 w-3.5 text-emerald-600" />
              {isAuthenticated
                ? "Synced across all your devices"
                : "Saved in this browser · Sign in to sync"}
            </span>
            {visibleBaseProducts.length > 0 && (
              <span className="font-medium text-zinc-700 dark:text-zinc-300 tabular-nums">
                Total {formatBDT(summaryStats.totalValue)}
                {summaryStats.priceDrops > 0 && (
                  <span className="text-emerald-700 dark:text-emerald-400">
                    {" "}
                    · {summaryStats.priceDrops} price drop
                    {summaryStats.priceDrops === 1 ? "" : "s"}
                  </span>
                )}
                {summaryStats.lowStock > 0 && (
                  <span className="text-amber-700 dark:text-amber-400">
                    {" "}
                    · {summaryStats.lowStock} low stock
                  </span>
                )}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {visibleBaseProducts.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => setShareOpen(true)}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface-bg)] px-3.5 text-xs font-semibold text-[var(--sf-title)] hover:border-[var(--sf-accent)] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 transition-colors"
              >
                <Share2 className="h-3.5 w-3.5" />
                Share wishlist
              </button>
              <button
                type="button"
                onClick={handleAddAllAvailable}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[var(--sf-btn-bg)] px-4 text-xs font-bold uppercase tracking-wider text-[var(--sf-btn-text)] hover:bg-[var(--sf-btn-hover)] dark:bg-white dark:text-zinc-950 transition-colors"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                Add all available to bag
              </button>
            </>
          )}
          <Link
            href="/shop"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface-bg)] px-4 text-xs font-semibold text-[var(--sf-title)] hover:border-[var(--sf-accent)] dark:border-zinc-700 dark:text-zinc-300 transition-colors"
          >
            Continue Shopping
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Sync Error Banner */}
      {syncError && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200">
          <span>Could not sync your wishlist. Check your connection and retry.</span>
          <button
            type="button"
            onClick={loadWishlist}
            className="inline-flex items-center gap-1 font-bold underline"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      )}

      {/* Loading State */}
      {loading ? (
        <WishlistSkeletonGrid />
      ) : visibleBaseProducts.length === 0 ? (
        <WishlistEmptyState
          isAuthenticated={isAuthenticated}
          suggestedProducts={recommendations}
        />
      ) : (
        <div className="space-y-6">
          {/* Collections Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            {["All", ...COLLECTIONS].map((col) => (
              <button
                key={col}
                type="button"
                onClick={() => setActiveCollection(col)}
                className={`h-8 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                  activeCollection === col
                    ? "border-[var(--sf-tab-active-bg)] bg-[var(--sf-tab-active-bg)] text-[var(--sf-tab-active-text)] dark:border-white dark:bg-white dark:text-zinc-950"
                    : "border-[var(--sf-border)] bg-[var(--sf-surface-bg)] text-[var(--sf-subtitle)] hover:border-[var(--sf-accent)] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
                }`}
              >
                {col === "All" ? "All Saved" : col}
              </button>
            ))}
          </div>

          {/* Toolbar */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            {/* Filter Chips */}
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "in_stock", label: "In stock" },
                  { id: "on_sale", label: "On sale" },
                  { id: "low_stock", label: "Low stock" },
                  { id: "wholesale", label: "Wholesale / MOQ" },
                  { id: "men", label: "Men" },
                  { id: "women", label: "Women" },
                  { id: "kids", label: "Kids" },
                ] as const
              ).map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setActiveFilter(chip.id)}
                  style={
                    activeFilter === chip.id
                      ? {
                          borderColor: "var(--sf-accent)",
                          backgroundColor: "color-mix(in srgb, var(--sf-accent) 10%, transparent)",
                          color: "var(--sf-accent)",
                        }
                      : undefined
                  }
                  className={`h-8 rounded-full border px-3 text-xs font-medium transition-colors ${
                    activeFilter === chip.id
                      ? "font-semibold"
                      : "border-[var(--sf-border)] bg-[var(--sf-surface-bg)] text-[var(--sf-subtitle)] hover:border-[var(--sf-accent)] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
                  }`}
                >
                  {chip.label}
                </button>
              ))}
            </div>

            {/* Search + Wholesale + Sort + View Toggle */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:flex-initial">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search wishlist..."
                  className="h-9 w-full sm:w-44 rounded-xl border border-zinc-200 bg-white pl-8 pr-3 text-xs dark:border-zinc-700 dark:bg-zinc-900"
                />
              </div>

              <button
                type="button"
                onClick={() => setWholesaleView((p) => !p)}
                className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors ${
                  wholesaleView
                    ? "border-[var(--sf-accent)] bg-[var(--sf-accent)] text-white"
                    : "border-[var(--sf-border)] bg-[var(--sf-surface-bg)] text-[var(--sf-title)] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                }`}
              >
                <Building2 className="h-3.5 w-3.5" />
                Wholesale view
              </button>

              <button
                type="button"
                onClick={() => setSelectionModeMobile((p) => !p)}
                className="sm:hidden inline-flex h-9 items-center gap-1 rounded-xl border border-zinc-200 bg-white px-3 text-xs font-semibold dark:border-zinc-700 dark:bg-zinc-900"
              >
                <CheckSquare className="h-3.5 w-3.5" />
                Select
              </button>

              <ModernSelect
                value={sortBy}
                onChange={(val) => setSortBy(val as any)}
                ariaLabel="Sort wishlist"
                align="right"
                triggerClassName="h-9"
                options={[
                  { value: "recent", label: "Recently added" },
                  { value: "price_asc", label: "Price: Low to High" },
                  { value: "price_desc", label: "Price: High to Low" },
                  { value: "discount", label: "Biggest discount" },
                  { value: "brand", label: "Brand A–Z" },
                ]}
              />

              <div className="inline-flex rounded-xl border border-zinc-200 bg-white p-0.5 dark:border-zinc-800 dark:bg-zinc-900">
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  aria-label="Grid view"
                  className={`rounded-lg p-1.5 ${
                    viewMode === "grid"
                      ? "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950"
                      : "text-zinc-400"
                  }`}
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("compact")}
                  aria-label="Compact list view"
                  className={`rounded-lg p-1.5 ${
                    viewMode === "compact"
                      ? "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950"
                      : "text-zinc-400"
                  }`}
                >
                  <List className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Grid / Compact List */}
          {paginatedProducts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-200 py-12 text-center text-xs text-zinc-500 dark:border-zinc-800">
              No saved items match your current filter.{" "}
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setActiveFilter("all");
                  setActiveCollection("All");
                }}
                className="font-semibold text-amber-700 underline"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div
              className={
                viewMode === "compact"
                  ? "grid grid-cols-1 gap-3"
                  : "grid grid-cols-2 gap-x-3 gap-y-5 md:grid-cols-3 md:gap-x-4 md:gap-y-6 lg:grid-cols-4 lg:gap-x-5 lg:gap-y-7 xl:grid-cols-5 xl:gap-x-6 xl:gap-y-8"
              }
            >
              {paginatedProducts.map((product) => (
                <WishlistCard
                  key={product._id}
                  product={product}
                  variant={
                    viewMode === "compact"
                      ? "compact"
                      : wholesaleView
                      ? "wholesale"
                      : "default"
                  }
                  selected={selectedIds.has(String(product._id))}
                  selectionModeMobile={selectionModeMobile}
                  savedColorName={meta.colors[String(product._id)]}
                  savedSizeName={meta.sizes[String(product._id)]}
                  collectionName={meta.collections[String(product._id)]}
                  collections={COLLECTIONS}
                  onToggleSelect={(id) =>
                    setSelectedIds((prev) => {
                      const next = new Set(prev);
                      if (next.has(id)) next.delete(id);
                      else next.add(id);
                      return next;
                    })
                  }
                  onRemove={handleRemoveWithUndo}
                  onMoveToBag={handleMoveToBag}
                  onAssignCollection={(pid, col) => {
                    persistMeta({
                      ...meta,
                      collections: { ...meta.collections, [pid]: col },
                    });
                    toast.success(`Moved to "${col}"`);
                  }}
                  onSaveColorSizeMemory={(pid, cName, sName) => {
                    persistMeta({
                      ...meta,
                      colors: cName ? { ...meta.colors, [pid]: cName } : meta.colors,
                      sizes: sName ? { ...meta.sizes, [pid]: sName } : meta.sizes,
                    });
                  }}
                  onQuickView={(p) => router.push(`/products/${p.slug}`)}
                />
              ))}
            </div>
          )}

          {/* Load More Pagination (Page size 20) */}
          {filteredProducts.length > visibleLimit && (
            <div className="pt-4 text-center space-y-2">
              <p className="text-xs text-zinc-500 tabular-nums">
                Showing {paginatedProducts.length} of {filteredProducts.length}
              </p>
              <button
                type="button"
                onClick={() => setVisibleLimit((v) => v + 20)}
                className="inline-flex h-10 items-center rounded-xl border border-zinc-300 bg-white px-6 text-xs font-bold uppercase tracking-wider text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
              >
                Load More
              </button>
            </div>
          )}
        </div>
      )}

      {/* Selection Action Bar */}
      <SelectionActionBar
        selectedCount={selectedIds.size}
        allSelected={
          paginatedProducts.length > 0 &&
          paginatedProducts.every((p) => selectedIds.has(String(p._id)))
        }
        collections={COLLECTIONS}
        onToggleSelectAll={() => {
          const allSel = paginatedProducts.every((p) =>
            selectedIds.has(String(p._id))
          );
          if (allSel) setSelectedIds(new Set());
          else setSelectedIds(new Set(paginatedProducts.map((p) => String(p._id))));
        }}
        onAddSelectedToBag={() => {
          const items = visibleBaseProducts.filter((p) =>
            selectedIds.has(String(p._id))
          );
          items.forEach((p) => {
            const sz =
              meta.sizes[String(p._id)] ||
              (typeof p.sizes?.[0] === "string"
                ? p.sizes[0]
                : (p.sizes?.[0] as any)?.name) ||
              "M";
            handleMoveToBag(p, meta.colors[String(p._id)] || "Standard", sz);
          });
          setSelectedIds(new Set());
        }}
        onRemoveSelected={async () => {
          for (const id of Array.from(selectedIds)) {
            await removeItem(id, isAuthenticated);
          }
          setSelectedIds(new Set());
          toast.success("Selected items removed from wishlist");
        }}
        onMoveSelectedToCollection={(col) => {
          const nextCols = { ...meta.collections };
          selectedIds.forEach((id) => {
            nextCols[id] = col;
          });
          persistMeta({ ...meta, collections: nextCols });
          setSelectedIds(new Set());
          toast.success(`Moved selected items to "${col}"`);
        }}
        onShareSelected={() => setShareOpen(true)}
        onCreateRfq={() => {
          const first = Array.from(selectedIds)[0];
          router.push(first ? `/bulk-order?productId=${first}` : "/bulk-order");
        }}
      />

      {/* Recommendations */}
      {visibleBaseProducts.length > 0 && recommendations.length > 0 && (
        <section className="pt-10 border-t border-[var(--sf-border)] dark:border-zinc-800 space-y-5">
          <h2 className="font-serif text-xl font-bold text-[var(--sf-title)] dark:text-white">
            You May Also Like
          </h2>
          <div className="grid grid-cols-2 gap-x-3 gap-y-5 md:grid-cols-3 md:gap-x-4 md:gap-y-6 lg:grid-cols-4 lg:gap-x-5 lg:gap-y-7 xl:grid-cols-5 xl:gap-x-6 xl:gap-y-8">
            {recommendations.slice(0, 5).map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Trust Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 rounded-2xl border border-[var(--sf-border)] bg-[var(--sf-surface-bg)] p-6 dark:border-zinc-800 dark:bg-zinc-900/50">
        {[
          { icon: Award, title: "Artisanal Quality", desc: "Combed luxury textiles" },
          { icon: Truck, title: "Express Delivery", desc: "24–48h Dhaka dispatch" },
          { icon: ShieldCheck, title: "Verified B2B Supply", desc: "Direct atelier pricing" },
          { icon: RotateCcw, title: "Seamless Exchanges", desc: "7-day easy exchange" },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--sf-page-bg)] border border-[var(--sf-border)] text-[var(--sf-accent)] dark:bg-zinc-950 dark:border-zinc-800">
                <Icon className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-[var(--sf-title)] dark:text-white">{item.title}</p>
                <p className="text-[11px] text-[var(--sf-subtitle)] dark:text-zinc-400">{item.desc}</p>
              </div>
            </div>
          );
        })}
      </section>

      {/* Share Dialog */}
      <ShareDialog
        open={shareOpen}
        itemCount={visibleBaseProducts.length}
        onClose={() => setShareOpen(false)}
      />

      {/* Undo Toast */}
      {undoProduct && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 right-6 z-50 flex items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-xs font-medium text-white shadow-xl"
        >
          <span>Removed {undoProduct.title} from wishlist</span>
          <button
            type="button"
            onClick={handleUndoRemove}
            className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1 text-xs font-semibold text-white hover:bg-white/25"
          >
            <Undo2 className="h-3 w-3" />
            Undo
          </button>
          <button
            type="button"
            onClick={() => setUndoProduct(null)}
            className="text-zinc-400 hover:text-white"
            aria-label="Dismiss"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
