"use client";

import React, { memo, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { IProduct } from "@/types";
import { resolvePrice } from "@/lib/pricing";
import { STANDARD_COLORS } from "@/lib/constants";
import { useCartStore } from "@/store/useCartStore";
import { useWishlistStore } from "@/store/useWishlistStore";
import { formatBDT } from "./pdp/formatBDT";
import { LazyImage } from "@/components/ui/LazyImage";
import {
  Heart,
  ShoppingBag,
  Eye,
  X,
  Plus,
  Minus,
  Layers,
  Check,
  Star,
  Image as ImageIcon,
  Bell,
  Zap,
} from "lucide-react";
import { toast } from "sonner";

export interface ProductCardProps {
  product: IProduct;
  priority?: boolean;
  variant?: "default" | "compact" | "list" | "wholesale";
}

const COLOR_HEX_MAP: Record<string, string> = {
  black: "#111111",
  "jet black": "#111111",
  white: "#FFFFFF",
  "crisp white": "#FFFFFF",
  navy: "#1B2A4A",
  "navy blue": "#1B2A4A",
  gray: "#8E9196",
  grey: "#8E9196",
  "heather gray": "#8E9196",
  sand: "#D2BBA0",
  "desert sand": "#D2BBA0",
  khaki: "#C3B091",
  olive: "#4B5320",
  "olive green": "#4B5320",
  burgundy: "#631A24",
  camel: "#C19A6B",
  brown: "#5c4033",
  blue: "#2563eb",
  red: "#dc2626",
  green: "#16a34a",
  yellow: "#eab308",
  pink: "#ec4899",
  beige: "#f5f5dc",
};

function getColorHex(colorName: string): string {
  const normalized = colorName.toLowerCase().trim();
  if (COLOR_HEX_MAP[normalized]) return COLOR_HEX_MAP[normalized];
  const standard = STANDARD_COLORS.find((c) => c.name.toLowerCase() === normalized);
  return standard ? standard.hex : "#71717A";
}

function isLightHex(hex: string): boolean {
  const c = hex.replace("#", "");
  if (c.length !== 6) return false;
  const r = parseInt(c.slice(0, 2), 16);
  const g = parseInt(c.slice(2, 4), 16);
  const b = parseInt(c.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 190;
}

function ProductCardComponent({
  product,
  priority = false,
  variant = "default",
}: ProductCardProps) {
  const router = useRouter();
  const { data: session } = useSession();
  const isAuthenticated = Boolean(session?.user);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const [hoveredColorIdx, setHoveredColorIdx] = useState<number | null>(null);
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [isCardHovered, setIsCardHovered] = useState(false);
  const [imgError, setImgError] = useState(false);

  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [justAddedSize, setJustAddedSize] = useState<string | null>(null);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [quickViewOpen, setQuickViewOpen] = useState(false);
  const [quickSize, setQuickSize] = useState("");
  const [quickQty, setQuickQty] = useState(1);

  const { addItem } = useCartStore();
  const isWishlisted = useWishlistStore((s) =>
    mounted
      ? isAuthenticated
        ? s.authIds.includes(String(product._id))
        : s.guestIds.includes(String(product._id))
      : false
  );
  const toggleWishlistItem = useWishlistStore((s) => s.toggleItem);

  const colors = useMemo(() => {
    if (!product.colors || product.colors.length === 0) return [];
    return product.colors.map((c, idx) => {
      if (typeof c === "string") {
        return {
          _id: `col-${idx}`,
          name: c,
          hex: getColorHex(c),
          images: product.images?.[idx] ? [product.images[idx]] : [],
        };
      }
      return {
        _id: c._id || `col-${idx}`,
        name: c.name,
        hex: c.hex || getColorHex(c.name),
        images: c.images || [],
      };
    });
  }, [product.colors, product.images]);

  const sizes = useMemo(() => {
    if (!product.sizes || product.sizes.length === 0) return ["S", "M", "L", "XL"];
    return product.sizes.map((s) => (typeof s === "string" ? s : s.name));
  }, [product.sizes]);

  const activeColorIdx = hoveredColorIdx !== null ? hoveredColorIdx : selectedColorIdx;
  const activeColor = colors[activeColorIdx] || colors[0];

  const primaryImage =
    activeColor?.images?.[0] ||
    product.images?.[0] ||
    "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?q=80&w=600";
  const secondaryImage =
    activeColor?.images?.[1] || product.images?.[1] || primaryImage;

  const basePrice = Number(product.basePrice || product.price || 0);
  const sellingPrice = resolvePrice(
    product,
    activeColor?._id || activeColor?.name || null,
    null
  );
  const hasDiscount = basePrice > sellingPrice && sellingPrice > 0;
  const discountPct = hasDiscount
    ? Math.round(((basePrice - sellingPrice) / basePrice) * 100)
    : 0;

  const getSizeStock = (szName: string): number => {
    if (!product.variants || product.variants.length === 0) return 15;
    const matched = product.variants.filter((v) => {
      const szMatch = v.size.toLowerCase() === szName.toLowerCase();
      if (!activeColor) return szMatch;
      const colMatch =
        v.colorId === activeColor._id ||
        v.colorId.toLowerCase() === activeColor.name.toLowerCase();
      return szMatch && colMatch;
    });
    if (matched.length === 0) return 0;
    return matched.reduce((sum, v) => sum + (v.stock || 0), 0);
  };

  const totalStock = useMemo(() => {
    if (!product.variants || product.variants.length === 0) return 25;
    return product.variants.reduce((sum, v) => sum + (v.stock || 0), 0);
  }, [product.variants]);

  const isSoldOut = totalStock <= 0;
  const isLowStock = totalStock > 0 && totalStock <= 5;

  const pdpHref = activeColor?.name
    ? `/products/${product.slug}?color=${encodeURIComponent(activeColor.name)}`
    : `/products/${product.slug}`;

  const handleToggleWishlist = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const res = await toggleWishlistItem(String(product._id), isAuthenticated);
    if (res.error) {
      toast.error(res.error);
    } else {
      toast.success(res.isWishlisted ? "Added to wishlist" : "Removed from wishlist");
    }
  };

  const handleQuickAddSize = (e: React.MouseEvent, sz: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (getSizeStock(sz) <= 0) return;

    addItem({
      productId: product._id,
      title: product.title,
      slug: product.slug,
      image: primaryImage,
      basePrice: sellingPrice,
      quantity: 1,
      size: sz,
      color: activeColor?.name || "Standard",
      moq: product.moq || 1,
      bulkPricing: product.bulkPricing || [],
      isBulkAvailable: product.isBulkAvailable || false,
    });
    setJustAddedSize(sz);
    toast.success(`Added ${product.title} (${sz}) to bag`);
    setTimeout(() => {
      setJustAddedSize(null);
      setQuickAddOpen(false);
      setMobileSheetOpen(false);
    }, 900);
  };

  // Top-left badges (max 2 on small cards; priority: discount, NEW, MOQ)
  const badges: { key: string; label: string; className: string; title?: string }[] = [];
  if (hasDiscount) {
    badges.push({
      key: "discount",
      label: `-${discountPct}% OFF`,
      className: "bg-rose-600 text-white",
    });
  }
  if (product.isNewArrival) {
    badges.push({
      key: "new",
      label: "NEW",
      className: "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950",
    });
  }
  if (product.isBulkAvailable || (product.moq && product.moq > 1)) {
    badges.push({
      key: "moq",
      label: `MOQ ${product.moq || 10}`,
      title: `Minimum order ${product.moq || 10} pcs`,
      className:
        variant === "wholesale"
          ? "bg-amber-600 text-white px-2.5 py-1 text-[11px]"
          : "border border-amber-500/80 bg-amber-50/95 text-amber-800 dark:bg-amber-950/80 dark:text-amber-200",
    });
  }
  const visibleBadges = variant === "compact" ? badges.slice(0, 2) : badges.slice(0, 2);

  // Wholesale lowest tier price hint
  const lowestWholesalePrice = useMemo(() => {
    const tiers = product.bulkTiers || [];
    if (tiers.length > 0) {
      const maxDisc = Math.max(...tiers.map((t) => t.discountPercent || 0));
      return {
        price: Math.round(sellingPrice * (1 - maxDisc / 100)),
        qty: Math.max(...tiers.map((t) => t.minQty || 0)),
      };
    }
    return null;
  }, [product.bulkTiers, sellingPrice]);

  // List layout variant
  if (variant === "list") {
    return (
      <article className="group flex flex-col sm:flex-row gap-4 rounded-2xl border border-zinc-200/90 bg-white p-3.5 transition-all hover:-translate-y-0.5 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900">
        <Link
          href={pdpHref}
          className="relative aspect-[4/5] w-full sm:w-44 shrink-0 overflow-hidden rounded-xl bg-[#F5F5F4] dark:bg-zinc-950"
        >
          <LazyImage
            src={primaryImage}
            alt={product.title}
            priority={priority}
            className="h-full w-full object-cover"
          />
        </Link>

        <div className="flex flex-1 flex-col justify-between py-1 space-y-3">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-zinc-400">
              <span>{product.brand || "China Origin"}</span>
              <span>{product.category}</span>
            </div>
            <Link href={pdpHref} className="block">
              <h3 className="font-serif text-lg font-bold text-zinc-950 hover:text-amber-700 dark:text-white line-clamp-1">
                {product.title}
              </h3>
            </Link>
            {product.description && (
              <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-2">
                {product.description}
              </p>
            )}
            <div className="flex flex-wrap gap-1 pt-1">
              {sizes.slice(0, 6).map((s) => (
                <span
                  key={s}
                  className="rounded border border-zinc-200 px-2 py-0.5 text-[10px] font-semibold text-zinc-600 dark:border-zinc-700 dark:text-zinc-300"
                >
                  {s}
                </span>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-zinc-100 dark:border-zinc-800">
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className="text-base font-bold text-zinc-950 dark:text-white">
                {formatBDT(sellingPrice)}
              </span>
              {hasDiscount && (
                <span className="text-xs text-zinc-400 line-through">
                  {formatBDT(basePrice)}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggleWishlist}
                aria-pressed={isWishlisted}
                aria-label="Toggle wishlist"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-zinc-200 hover:bg-zinc-50 dark:border-zinc-700"
              >
                <Heart
                  className={`h-4 w-4 ${
                    isWishlisted ? "fill-rose-500 text-rose-500" : "text-zinc-500"
                  }`}
                />
              </button>
              <Link
                href={pdpHref}
                className="inline-flex h-9 items-center rounded-xl bg-zinc-950 px-4 text-xs font-bold uppercase tracking-wider text-white dark:bg-white dark:text-zinc-950"
              >
                Select Size
              </Link>
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <>
      <article
        onMouseEnter={() => setIsCardHovered(true)}
        onMouseLeave={() => {
          setIsCardHovered(false);
          setHoveredColorIdx(null);
          setQuickAddOpen(false);
        }}
        style={
          isCardHovered
            ? {
                borderColor:
                  "color-mix(in srgb, var(--sf-accent) 42%, var(--sf-border))",
                boxShadow:
                  "0 8px 22px -8px color-mix(in srgb, var(--sf-accent) 22%, transparent), 0 2px 8px -2px rgba(0,0,0,0.04)",
              }
            : undefined
        }
        className="group relative flex flex-col rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface-bg)] overflow-hidden transition-all duration-300 hover:-translate-y-0.5 dark:border-zinc-800 dark:bg-zinc-900"
      >
        {/* Image Container */}
        <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#F5F5F4] dark:bg-zinc-950">
          <Link href={pdpHref} prefetch className="block h-full w-full">
            {imgError ? (
              <div className="flex h-full w-full items-center justify-center text-zinc-300">
                <ImageIcon className="h-10 w-10" />
              </div>
            ) : (
              <>
                <LazyImage
                  src={primaryImage}
                  alt={product.title}
                  priority={priority}
                  onImageError={() => setImgError(true)}
                  className={`h-full w-full object-cover transition-all duration-500 ${
                    isSoldOut ? "opacity-55 grayscale-[30%]" : ""
                  } ${
                    isCardHovered && secondaryImage !== primaryImage
                      ? "opacity-0 scale-105"
                      : "opacity-100 group-hover:scale-[1.03]"
                  }`}
                />
                {secondaryImage !== primaryImage && isCardHovered && (
                  <img
                    src={secondaryImage}
                    alt={`${product.title} alternate view`}
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-cover transition-all duration-500 opacity-100 scale-105"
                  />
                )}
              </>
            )}
          </Link>

          {/* Top-Left Stacked Badges */}
          <div className="pointer-events-none absolute top-2.5 left-2.5 flex flex-col items-start gap-1">
            {visibleBadges.map((b) => (
              <span
                key={b.key}
                title={b.title}
                className={`pointer-events-auto inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider shadow-2xs ${b.className}`}
              >
                {b.key === "moq" && <Layers className="h-2.5 w-2.5" />}
                {b.label}
              </span>
            ))}
          </div>

          {/* Top-Right Wishlist & Quick View */}
          <div className="absolute top-2.5 right-2.5 flex flex-col gap-1.5">
            <button
              type="button"
              onClick={handleToggleWishlist}
              aria-pressed={isWishlisted}
              aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
              className={`flex h-9 w-9 items-center justify-center rounded-full bg-white/90 backdrop-blur shadow-sm transition-transform active:scale-125 hover:scale-105 dark:bg-zinc-900/90 ${
                isWishlisted ? "text-rose-500" : "text-zinc-700 dark:text-zinc-200"
              }`}
            >
              <Heart className={`h-4 w-4 ${isWishlisted ? "fill-current" : ""}`} />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setQuickSize(sizes[0] || "M");
                setQuickViewOpen(true);
              }}
              aria-label="Quick view"
              className="hidden sm:flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-zinc-700 backdrop-blur shadow-sm opacity-0 transition-all group-hover:opacity-100 hover:scale-105 dark:bg-zinc-900/90 dark:text-zinc-200"
            >
              <Eye className="h-4 w-4" />
            </button>
          </div>

          {/* Sold Out Overlay */}
          {isSoldOut && (
            <div className="absolute inset-x-3 bottom-3 flex items-center justify-between rounded-xl bg-zinc-950/90 px-3 py-2 text-white backdrop-blur">
              <span className="text-[11px] font-bold uppercase tracking-wider">
                Sold Out
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  toast.success("We'll notify you when this style is restocked");
                }}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-400 hover:underline"
              >
                <Bell className="h-3 w-3" />
                Notify me
              </button>
            </div>
          )}

          {/* Desktop Slide-Up Quick Add Bar */}
          {!isSoldOut && variant !== "wholesale" && (
            <div className="hidden sm:block absolute inset-x-2.5 bottom-2.5">
              {!quickAddOpen ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setQuickAddOpen(true);
                  }}
                  className="w-full h-9 rounded-xl bg-[var(--sf-surface-bg)] border border-[var(--sf-border)] text-[var(--sf-title)] text-[11px] font-bold uppercase tracking-wider shadow-md opacity-0 translate-y-2 transition-all duration-200 group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:translate-y-0 hover:bg-[var(--sf-btn-bg)] hover:text-[var(--sf-btn-text)] hover:border-[var(--sf-btn-bg)] dark:bg-zinc-900 dark:border-zinc-700 dark:text-white dark:hover:bg-white dark:hover:text-zinc-950"
                >
                  + Quick Add
                </button>
              ) : (
                <div
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                  className="rounded-xl bg-white/95 backdrop-blur p-2.5 shadow-xl border border-zinc-200 dark:bg-zinc-900/95 dark:border-zinc-700 space-y-1.5"
                >
                  <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                    Select Size
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {sizes.map((sz) => {
                      const out = getSizeStock(sz) <= 0;
                      const added = justAddedSize === sz;
                      return (
                        <button
                          key={sz}
                          type="button"
                          disabled={out}
                          onClick={(e) => handleQuickAddSize(e, sz)}
                          className={`min-w-[32px] h-7 px-1.5 rounded-md border text-[11px] font-bold transition-colors ${
                            added
                              ? "border-emerald-600 bg-emerald-600 text-white"
                              : out
                              ? "border-zinc-200 text-zinc-300 line-through cursor-not-allowed dark:border-zinc-800 dark:text-zinc-600"
                              : "border-[var(--sf-border)] bg-[var(--sf-surface-bg)] text-[var(--sf-title)] hover:border-[var(--sf-btn-bg)] hover:bg-[var(--sf-btn-bg)] hover:text-[var(--sf-btn-text)] dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                          }`}
                        >
                          {added ? <Check className="h-3 w-3 mx-auto" /> : sz}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Mobile Quick Add Bag Icon */}
          {!isSoldOut && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setMobileSheetOpen(true);
              }}
              aria-label="Quick add to bag"
              className="sm:hidden absolute bottom-2.5 right-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-zinc-950 shadow-md dark:bg-zinc-900/95 dark:text-white"
            >
              <ShoppingBag className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Card Content */}
        <div className="flex flex-1 flex-col justify-between p-4 space-y-2.5">
          <div className="space-y-1.5">
            {/* Brand & Department */}
            <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-widest text-[var(--sf-subtitle)]">
              <span className="truncate">{product.brand || "China Origin"}</span>
              <span className="shrink-0">{product.category}</span>
            </div>

            {/* Title */}
            <Link href={pdpHref} className="block">
              <h3
                title={product.title}
                className="font-serif text-sm font-semibold text-[var(--sf-title)] hover:text-[var(--sf-accent)] dark:text-zinc-100 dark:hover:text-amber-400 line-clamp-2 leading-snug"
              >
                {product.title}
              </h3>
            </Link>

            {/* Optional Rating */}
            {(product as any).ratingCount > 0 && (
              <div className="flex items-center gap-1 text-[11px] text-zinc-500">
                <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                  {((product as any).ratingAvg || 5).toFixed(1)}
                </span>
                <span>({(product as any).ratingCount})</span>
              </div>
            )}

            {/* Color Swatches (up to 4 + overflow) */}
            {colors.length > 0 && (
              <div className="flex items-center gap-1.5 pt-0.5">
                {colors.slice(0, 4).map((col, idx) => {
                  const selected = idx === selectedColorIdx;
                  const light = isLightHex(col.hex);
                  return (
                    <button
                      key={col._id || col.name}
                      type="button"
                      title={col.name}
                      aria-label={`Select color ${col.name}`}
                      onMouseEnter={() => setHoveredColorIdx(idx)}
                      onMouseLeave={() => setHoveredColorIdx(null)}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setSelectedColorIdx(idx);
                      }}
                      className={`h-4 w-4 rounded-full border transition-transform ${
                        selected
                          ? "ring-2 ring-[var(--sf-accent)] border-[var(--sf-accent)] ring-offset-1 scale-110 dark:ring-white dark:ring-offset-zinc-900"
                          : light
                          ? "border-zinc-300 dark:border-zinc-600"
                          : "border-black/15"
                      }`}
                      style={{ backgroundColor: col.hex }}
                    />
                  );
                })}
                {colors.length > 4 && (
                  <span className="text-[10px] font-semibold text-zinc-400">
                    +{colors.length - 4}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Price Block + Low Stock + Wholesale CTA */}
          <div className="space-y-2 pt-1">
            <div className="flex flex-wrap items-baseline gap-2 tabular-nums">
              <span className="text-sm sm:text-base font-bold text-zinc-950 dark:text-white">
                {formatBDT(sellingPrice)}
              </span>
              {hasDiscount && (
                <span className="text-xs text-zinc-400 line-through">
                  {formatBDT(basePrice)}
                </span>
              )}
            </div>

            {isLowStock && (
              <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                Only {totalStock} left
              </p>
            )}

            {variant === "wholesale" && (
              <div className="space-y-2 pt-1 border-t border-zinc-100 dark:border-zinc-800">
                {lowestWholesalePrice && (
                  <p className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                    From {formatBDT(lowestWholesalePrice.price)} at{" "}
                    {lowestWholesalePrice.qty}+ pcs
                  </p>
                )}
                <Link
                  href={`/bulk-order?productId=${product._id}`}
                  className="inline-flex h-9 w-full items-center justify-center rounded-xl bg-amber-600 text-[11px] font-bold uppercase tracking-wider text-white hover:bg-amber-700 transition-colors"
                >
                  Add Bulk Order
                </Link>
              </div>
            )}
          </div>
        </div>
      </article>

      {/* Mobile Size Picker Bottom Sheet */}
      {mobileSheetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Select size for ${product.title}`}
          className="fixed inset-0 z-50 flex items-end bg-black/50 sm:hidden"
          onClick={() => setMobileSheetOpen(false)}
        >
          <div
            className="w-full rounded-t-2xl bg-white p-5 space-y-4 dark:bg-zinc-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-zinc-950 dark:text-white line-clamp-1">
                  {product.title}
                </p>
                <p className="text-xs font-semibold text-amber-700">
                  {formatBDT(sellingPrice)} · {activeColor?.name || "Standard"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMobileSheetOpen(false)}
                className="rounded-full p-1 text-zinc-400"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {sizes.map((sz) => {
                const out = getSizeStock(sz) <= 0;
                return (
                  <button
                    key={sz}
                    type="button"
                    disabled={out}
                    onClick={(e) => handleQuickAddSize(e, sz)}
                    className={`h-11 rounded-xl border text-xs font-bold ${
                      out
                        ? "border-zinc-200 text-zinc-300 line-through dark:border-zinc-800"
                        : "border-zinc-300 text-zinc-900 hover:bg-zinc-950 hover:text-white dark:border-zinc-700 dark:text-white"
                    }`}
                  >
                    {sz}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Quick View Modal */}
      {quickViewOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Quick view ${product.title}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
          onClick={() => setQuickViewOpen(false)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl border border-zinc-200 bg-white overflow-hidden shadow-2xl grid grid-cols-1 sm:grid-cols-2 dark:border-zinc-800 dark:bg-zinc-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="aspect-[4/5] bg-[#F5F5F4] dark:bg-zinc-950">
              <img
                src={primaryImage}
                alt={product.title}
                className="h-full w-full object-cover"
              />
            </div>

            <div className="p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-amber-600">
                      {product.brand || "China Origin"}
                    </p>
                    <h3 className="font-serif text-lg font-bold text-zinc-950 dark:text-white">
                      {product.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setQuickViewOpen(false)}
                    className="rounded-full p-1 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex items-baseline gap-2 tabular-nums">
                  <span className="text-xl font-bold text-zinc-950 dark:text-white">
                    {formatBDT(sellingPrice)}
                  </span>
                  {hasDiscount && (
                    <span className="text-xs text-zinc-400 line-through">
                      {formatBDT(basePrice)}
                    </span>
                  )}
                </div>

                {/* Sizes */}
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                    Size
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {sizes.map((sz) => {
                      const out = getSizeStock(sz) <= 0;
                      return (
                        <button
                          key={sz}
                          type="button"
                          disabled={out}
                          onClick={() => setQuickSize(sz)}
                          className={`min-w-[40px] h-9 px-2.5 rounded-lg border text-xs font-bold ${
                            out
                              ? "border-zinc-200 text-zinc-300 line-through"
                              : quickSize === sz
                              ? "border-zinc-950 bg-zinc-950 text-white dark:border-white dark:bg-white dark:text-zinc-950"
                              : "border-zinc-200 text-zinc-800 dark:border-zinc-700 dark:text-zinc-200"
                          }`}
                        >
                          {sz}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Quantity */}
                <div className="flex items-center gap-3">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                    Qty
                  </span>
                  <div className="inline-flex h-9 items-center rounded-lg border border-zinc-200 dark:border-zinc-700">
                    <button
                      type="button"
                      onClick={() => setQuickQty((q) => Math.max(1, q - 1))}
                      className="px-2.5 text-zinc-600"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-7 text-center text-xs font-bold tabular-nums">
                      {quickQty}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuickQty((q) => q + 1)}
                      className="px-2.5 text-zinc-600"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (!quickSize) return;
                      addItem({
                        productId: product._id,
                        title: product.title,
                        slug: product.slug,
                        image: primaryImage,
                        basePrice: sellingPrice,
                        quantity: quickQty,
                        size: quickSize,
                        color: activeColor?.name || "Standard",
                        moq: product.moq || 1,
                        bulkPricing: product.bulkPricing || [],
                        isBulkAvailable: product.isBulkAvailable || false,
                      });
                      setQuickViewOpen(false);
                      toast.success(`Added ${product.title} to bag`);
                    }}
                    className="h-10 rounded-xl bg-zinc-950 text-xs font-bold uppercase tracking-wider text-white dark:bg-white dark:text-zinc-950"
                  >
                    Add to Bag
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!quickSize) return;
                      addItem({
                        productId: product._id,
                        title: product.title,
                        slug: product.slug,
                        image: primaryImage,
                        basePrice: sellingPrice,
                        quantity: quickQty,
                        size: quickSize,
                        color: activeColor?.name || "Standard",
                        moq: product.moq || 1,
                        bulkPricing: product.bulkPricing || [],
                        isBulkAvailable: product.isBulkAvailable || false,
                      });
                      setQuickViewOpen(false);
                      router.push("/checkout");
                    }}
                    className="inline-flex h-10 items-center justify-center gap-1 rounded-xl bg-amber-600 text-xs font-bold uppercase tracking-wider text-white"
                  >
                    <Zap className="h-3.5 w-3.5 fill-current" />
                    Buy Now
                  </button>
                </div>
                <Link
                  href={pdpHref}
                  className="block text-center text-xs font-semibold text-zinc-500 hover:text-zinc-950 dark:hover:text-white pt-1"
                >
                  View full details →
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

const ProductCard = memo(ProductCardComponent);
export default ProductCard;
