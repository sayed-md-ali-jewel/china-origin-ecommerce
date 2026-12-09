"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { IProduct } from "@/types";
import { resolvePrice } from "@/lib/pricing";
import { STANDARD_COLORS } from "@/lib/constants";
import { formatBDT } from "@/components/products/pdp/formatBDT";
import {
  Heart,
  Trash2,
  Eye,
  Check,
  Layers,
  ShoppingBag,
  Bell,
  Image as ImageIcon,
  FolderInput,
  X,
} from "lucide-react";

export interface WishlistCardProps {
  product: IProduct;
  variant?: "default" | "compact" | "wholesale";
  selected: boolean;
  selectionModeMobile: boolean;
  savedColorName?: string;
  savedSizeName?: string;
  collectionName?: string;
  collections: string[];
  onToggleSelect: (id: string) => void;
  onRemove: (product: IProduct) => void;
  onMoveToBag: (product: IProduct, colorName: string, sizeName: string, qty?: number, unitPrice?: number) => void;
  onAssignCollection: (productId: string, collection: string) => void;
  onSaveColorSizeMemory: (productId: string, colorName?: string, sizeName?: string) => void;
  onQuickView: (product: IProduct) => void;
}

function getColorHex(colorName: string): string {
  const norm = colorName.toLowerCase().trim();
  const std = STANDARD_COLORS.find((c) => c.name.toLowerCase() === norm);
  return std ? std.hex : "#52525B";
}

function isLightHex(hex: string): boolean {
  const c = hex.replace("#", "");
  if (c.length !== 6) return false;
  const r = parseInt(c.slice(0, 2), 16);
  const g = parseInt(c.slice(2, 4), 16);
  const b = parseInt(c.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 190;
}

export function WishlistCard({
  product,
  variant = "default",
  selected,
  selectionModeMobile,
  savedColorName,
  savedSizeName,
  collectionName,
  collections,
  onToggleSelect,
  onRemove,
  onMoveToBag,
  onAssignCollection,
  onSaveColorSizeMemory,
  onQuickView,
}: WishlistCardProps) {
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

  const initialColorIdx = useMemo(() => {
    if (!savedColorName || colors.length === 0) return 0;
    const found = colors.findIndex(
      (c) => c.name.toLowerCase() === savedColorName.toLowerCase()
    );
    return found >= 0 ? found : 0;
  }, [savedColorName, colors]);

  const [selectedColorIdx, setSelectedColorIdx] = useState(initialColorIdx);
  const [hoveredColorIdx, setHoveredColorIdx] = useState<number | null>(null);
  const [isCardHovered, setIsCardHovered] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [sizePickerOpen, setSizePickerOpen] = useState(false);
  const [collectionMenuOpen, setCollectionMenuOpen] = useState(false);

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
    savedSizeName || null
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

  const lowestWholesale = useMemo(() => {
    const tiers = product.bulkTiers || [];
    if (tiers.length === 0) return null;
    const maxDisc = Math.max(...tiers.map((t) => t.discountPercent || 0));
    const minQty = Math.max(...tiers.map((t) => t.minQty || 0));
    return {
      price: Math.round(sellingPrice * (1 - maxDisc / 100)),
      qty: minQty,
    };
  }, [product.bulkTiers, sellingPrice]);

  const pdpHref = activeColor?.name
    ? `/products/${product.slug}?color=${encodeURIComponent(activeColor.name)}`
    : `/products/${product.slug}`;

  const statusPill = isSoldOut ? (
    <span className="inline-flex items-center rounded-full bg-zinc-200 px-2 py-0.5 text-[10px] font-bold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
      Sold out
    </span>
  ) : isLowStock ? (
    <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
      Only {totalStock} left
    </span>
  ) : (
    <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
      In stock
    </span>
  );

  // Compact horizontal list variant
  if (variant === "compact") {
    return (
      <article className="group flex items-center gap-4 rounded-2xl border border-zinc-200/90 bg-white p-3 transition-all hover:shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <input
          type="checkbox"
          checked={selected}
          onChange={() => onToggleSelect(String(product._id))}
          aria-label={`Select ${product.title}`}
          className="h-4 w-4 shrink-0 rounded border-zinc-300 accent-zinc-950 dark:accent-amber-500"
        />

        <Link
          href={pdpHref}
          className="relative h-28 w-24 shrink-0 overflow-hidden rounded-xl bg-[#F5F5F4] dark:bg-zinc-950"
        >
          <img
            src={primaryImage}
            alt={product.title}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        </Link>

        <div className="flex-1 min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
              {product.brand || "China Origin"}
            </span>
            {statusPill}
            {savedSizeName && (
              <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                Size {savedSizeName}
              </span>
            )}
          </div>

          <Link href={pdpHref} className="block">
            <h3 className="font-serif text-sm font-bold text-zinc-950 dark:text-white truncate">
              {product.title}
            </h3>
          </Link>

          <div className="flex flex-wrap items-baseline gap-2 tabular-nums">
            <span className="text-sm font-bold text-zinc-950 dark:text-white">
              {formatBDT(sellingPrice)}
            </span>
            {hasDiscount && (
              <span className="text-xs text-zinc-400 line-through">
                {formatBDT(basePrice)}
              </span>
            )}
            {hasDiscount && (
              <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                Price dropped by {formatBDT(basePrice - sellingPrice)}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!isSoldOut ? (
            <button
              type="button"
              onClick={() => {
                if (savedSizeName && getSizeStock(savedSizeName) > 0) {
                  onMoveToBag(
                    product,
                    activeColor?.name || "Standard",
                    savedSizeName
                  );
                } else {
                  setSizePickerOpen(true);
                }
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[var(--sf-btn-bg)] px-3.5 text-xs font-bold text-[var(--sf-btn-text)] hover:bg-[var(--sf-btn-hover)] dark:bg-white dark:text-zinc-950 transition-colors"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Move to Bag</span>
            </button>
          ) : (
            <span className="text-xs font-semibold text-zinc-400">Sold out</span>
          )}
          <button
            type="button"
            onClick={() => onRemove(product)}
            aria-label={`Remove ${product.title} from wishlist`}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-200 text-zinc-400 hover:bg-rose-50 hover:text-rose-600 dark:border-zinc-700"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </article>
    );
  }

  return (
    <article
      onMouseEnter={() => setIsCardHovered(true)}
      onMouseLeave={() => {
        setIsCardHovered(false);
        setHoveredColorIdx(null);
      }}
      className={`group sf-card-hover relative flex flex-col rounded-2xl border bg-[var(--sf-surface-bg)] overflow-hidden hover:-translate-y-0.5 dark:bg-zinc-900 ${
        selected
          ? "border-[var(--sf-accent)] ring-2 ring-[var(--sf-accent)]/20 dark:border-amber-500"
          : "border-[var(--sf-border)] dark:border-zinc-800"
      }`}
    >
      {/* Image */}
      <div className="relative aspect-square w-full overflow-hidden bg-[#F5F5F4] dark:bg-zinc-950">
        <Link href={pdpHref} className="block h-full w-full">
          {imgError ? (
            <div className="flex h-full w-full items-center justify-center text-zinc-300">
              <ImageIcon className="h-10 w-10" />
            </div>
          ) : (
            <>
              <img
                src={primaryImage}
                alt={product.title}
                loading="lazy"
                onError={() => setImgError(true)}
                className={`h-full w-full object-cover transition-all duration-500 ${
                  isSoldOut ? "opacity-55 grayscale-[30%]" : ""
                } ${
                  isCardHovered && secondaryImage !== primaryImage
                    ? "opacity-0 scale-105"
                    : "opacity-100 group-hover:scale-[1.03]"
                }`}
              />
              {secondaryImage !== primaryImage && (
                <img
                  src={secondaryImage}
                  alt={`${product.title} alternate view`}
                  loading="lazy"
                  className={`absolute inset-0 h-full w-full object-cover transition-all duration-500 ${
                    isCardHovered ? "opacity-100 scale-105" : "opacity-0 scale-100"
                  }`}
                />
              )}
            </>
          )}
        </Link>

        {/* Selection Checkbox + Top-Left Badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-col items-start gap-1.5">
          <div
            className={`transition-opacity ${
              selected || selectionModeMobile
                ? "opacity-100"
                : "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"
            }`}
          >
            <input
              type="checkbox"
              checked={selected}
              onChange={() => onToggleSelect(String(product._id))}
              aria-label={`Select ${product.title}`}
              className="h-5 w-5 rounded-md border-zinc-300 bg-white/95 shadow-sm accent-zinc-950 cursor-pointer dark:accent-amber-500"
            />
          </div>

          {hasDiscount && (
            <span className="inline-flex items-center rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
              -{discountPct}% OFF
            </span>
          )}

          {(product.isBulkAvailable || (product.moq && product.moq > 1)) && (
            <span
              title={`Minimum order ${product.moq || 10} pcs`}
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                variant === "wholesale"
                  ? "bg-amber-600 text-white"
                  : "border border-amber-500/80 bg-amber-50/95 text-amber-800 dark:bg-amber-950/80 dark:text-amber-200"
              }`}
            >
              <Layers className="h-2.5 w-2.5" />
              MOQ {product.moq || 10}
            </span>
          )}
        </div>

        {/* Top-Right Heart / Remove + Quick View */}
        <div className="absolute top-2.5 right-2.5 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onRemove(product);
            }}
            aria-pressed="true"
            aria-label={`Remove ${product.title} from wishlist`}
            title="Remove from wishlist"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-rose-500 backdrop-blur shadow-sm transition-transform hover:scale-110 active:scale-90 dark:bg-zinc-900/90"
          >
            <Heart className="h-4 w-4 fill-current" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onQuickView(product);
            }}
            aria-label="Quick view"
            title="Quick view"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-zinc-700 backdrop-blur shadow-sm opacity-0 transition-all group-hover:opacity-100 hover:scale-105 dark:bg-zinc-900/90 dark:text-zinc-200"
          >
            <Eye className="h-4 w-4" />
          </button>
        </div>

        {/* Inline Size Picker Overlay */}
        {sizePickerOpen && !isSoldOut && (
          <div
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            className="absolute inset-x-2.5 bottom-2.5 rounded-xl border border-zinc-200 bg-white/95 p-3 shadow-xl backdrop-blur dark:border-zinc-700 dark:bg-zinc-900/95 space-y-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                Select Size
              </span>
              <button
                type="button"
                onClick={() => setSizePickerOpen(false)}
                className="text-zinc-400 hover:text-zinc-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="flex flex-wrap gap-1">
              {sizes.map((sz) => {
                const out = getSizeStock(sz) <= 0;
                return (
                  <button
                    key={sz}
                    type="button"
                    disabled={out}
                    onClick={() => {
                      onSaveColorSizeMemory(
                        String(product._id),
                        activeColor?.name,
                        sz
                      );
                      onMoveToBag(product, activeColor?.name || "Standard", sz);
                      setSizePickerOpen(false);
                    }}
                    className={`min-w-[34px] h-8 px-2 rounded-lg border text-[11px] font-bold ${
                      out
                        ? "border-zinc-200 text-zinc-300 line-through cursor-not-allowed dark:border-zinc-800"
                        : "border-zinc-200 bg-white text-zinc-900 hover:bg-zinc-950 hover:text-white dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                    }`}
                  >
                    {sz}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col justify-between p-3.5 space-y-3">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-widest text-zinc-400">
            <span className="truncate">{product.brand || "China Origin"}</span>
            <span className="shrink-0">{product.category}</span>
          </div>

          <Link href={pdpHref} className="block">
            <h3
              title={product.title}
              className="font-serif text-sm font-semibold text-[var(--sf-title)] hover:text-[var(--sf-accent)] dark:text-zinc-100 line-clamp-2 leading-snug"
            >
              {product.title}
            </h3>
          </Link>

          {/* Status + Saved Size + Collection */}
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            {statusPill}
            {savedSizeName && (
              <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                Size {savedSizeName}
              </span>
            )}
            {collectionName && (
              <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                {collectionName}
              </span>
            )}
          </div>

          {/* Color Swatches */}
          {colors.length > 0 && (
            <div className="flex items-center gap-1.5 pt-1">
              {colors.slice(0, 4).map((col, idx) => {
                const isSel = idx === selectedColorIdx;
                const light = isLightHex(col.hex);
                return (
                  <button
                    key={col._id || col.name}
                    type="button"
                    title={col.name}
                    aria-label={`Select color ${col.name}`}
                    onMouseEnter={() => setHoveredColorIdx(idx)}
                    onMouseLeave={() => setHoveredColorIdx(null)}
                    onClick={() => {
                      setSelectedColorIdx(idx);
                      onSaveColorSizeMemory(String(product._id), col.name, savedSizeName);
                    }}
                    className={`h-4 w-4 rounded-full border transition-transform ${
                      isSel
                        ? "ring-2 ring-[var(--sf-accent)] border-[var(--sf-accent)] ring-offset-1 scale-110 dark:ring-white dark:ring-offset-zinc-900"
                        : light
                        ? "border-zinc-300"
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

        {/* Price + Price-Drop Signal + Primary Action */}
        <div className="space-y-2.5 pt-1">
          <div>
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
            {hasDiscount && (
              <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                Price dropped by {formatBDT(basePrice - sellingPrice)}
              </p>
            )}
            {variant === "wholesale" && lowestWholesale && (
              <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 mt-0.5">
                From {formatBDT(lowestWholesale.price)} at {lowestWholesale.qty}+ pcs
              </p>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {isSoldOut ? (
              <button
                type="button"
                onClick={() =>
                  onMoveToBag(product, activeColor?.name || "Standard", "Notify")
                }
                className="flex-1 inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 text-xs font-bold text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
              >
                <Bell className="h-3.5 w-3.5" />
                Notify Me
              </button>
            ) : variant === "wholesale" ? (
              <Link
                href={`/bulk-order?productId=${product._id}`}
                className="flex-1 inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[var(--sf-accent)] text-xs font-bold uppercase tracking-wider text-white hover:opacity-90 transition-colors"
              >
                Add Bulk Order
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (savedSizeName && getSizeStock(savedSizeName) > 0) {
                    onMoveToBag(
                      product,
                      activeColor?.name || "Standard",
                      savedSizeName
                    );
                  } else {
                    setSizePickerOpen((p) => !p);
                  }
                }}
                className="flex-1 inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[var(--sf-btn-bg)] text-xs font-bold uppercase tracking-wider text-[var(--sf-btn-text)] hover:bg-[var(--sf-btn-hover)] transition-colors dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                Move to Bag
              </button>
            )}

            {/* Move to Collection */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setCollectionMenuOpen((p) => !p)}
                title="Move to collection"
                aria-label="Move to collection"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-200 text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900 dark:border-zinc-700 dark:hover:bg-zinc-800"
              >
                <FolderInput className="h-4 w-4" />
              </button>
              {collectionMenuOpen && (
                <div className="absolute right-0 bottom-full z-30 mb-1.5 w-40 rounded-xl border border-zinc-200 bg-white p-1 shadow-xl dark:border-zinc-700 dark:bg-zinc-900">
                  {collections.map((col) => (
                    <button
                      key={col}
                      type="button"
                      onClick={() => {
                        onAssignCollection(String(product._id), col);
                        setCollectionMenuOpen(false);
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs hover:bg-zinc-50 dark:hover:bg-zinc-800"
                    >
                      <span>{col}</span>
                      {collectionName === col && (
                        <Check className="h-3 w-3 text-emerald-600" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
