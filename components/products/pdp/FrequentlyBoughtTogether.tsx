"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ShoppingBag,
  Check,
  Sparkles,
  ArrowUpRight,
  Truck,
} from "lucide-react";
import { IProduct } from "@/types";
import { formatBDT } from "./formatBDT";

interface FrequentlyBoughtTogetherProps {
  currentProduct: IProduct;
  currentPrice: number;
  currentImage: string;
  companions: IProduct[];
  bundleDiscountPercent?: number;
  onAddBundle: (products: IProduct[], appliedDiscountPercent: number) => void;
}

export function FrequentlyBoughtTogether({
  currentProduct,
  currentPrice,
  currentImage,
  companions,
  bundleDiscountPercent = 0,
  onAddBundle,
}: FrequentlyBoughtTogetherProps) {
  const bundleItems = companions
    .filter((p) => p._id !== currentProduct._id)
    .slice(0, 3);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    () => new Set(bundleItems.map((p) => p._id)),
  );

  if (bundleItems.length === 0) return null;

  const toggleId = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const getProductPrice = (p: IProduct) =>
    p.salePrice && p.salePrice > 0 ? p.salePrice : p.basePrice || p.price || 0;

  const selectedCompanions = bundleItems.filter((p) => selectedIds.has(p._id));
  const rawTotal = selectedCompanions.reduce(
    (sum, p) => sum + getProductPrice(p),
    0
  );
  const isDiscountActive =
    bundleDiscountPercent > 0 && selectedCompanions.length >= 2;
  const appliedDiscountPercent = isDiscountActive ? bundleDiscountPercent : 0;
  const bundleSavings = isDiscountActive
    ? Math.round(rawTotal * (bundleDiscountPercent / 100))
    : 0;
  const combinedTotal = Math.max(0, rawTotal - bundleSavings);

  const allCards = bundleItems.map((item) => ({
    product: item,
    isCurrent: false,
    image: item.images?.[0] || currentImage,
    price: getProductPrice(item),
    checked: selectedIds.has(item._id),
  }));

  return (
    <section className="rounded-2xl border border-zinc-200/90 bg-white p-5 sm:p-7 shadow-xs space-y-6 dark:border-zinc-800 dark:bg-zinc-900">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-zinc-100 dark:border-zinc-800">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-amber-700 dark:text-amber-400">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Complete the Look</span>
          </div>
          <h2 className="font-serif text-xl sm:text-2xl font-bold tracking-tight text-zinc-950 dark:text-white mt-0.5">
            Frequently Bought Together
          </h2>
        </div>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Curated pairings from the same atelier collection
        </p>
      </div>

      {/* Balanced 12-Col Layout: 8 Cols Editorial Cards + 4 Cols Bundle Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left 8 Cols: 3-Column Card Grid */}
        <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-3 gap-3.5 sm:gap-4">
          {allCards.map(({ product, isCurrent, image, price, checked }) => (
            <div
              key={product._id}
              onClick={() => !isCurrent && toggleId(product._id)}
              className={`group relative flex flex-col rounded-xl border overflow-hidden transition-all duration-200 ${
                !isCurrent ? "cursor-pointer" : ""
              } ${
                checked
                  ? "border-zinc-900 bg-white shadow-xs dark:border-zinc-200 dark:bg-zinc-950"
                  : "border-zinc-200 bg-zinc-50/50 opacity-55 hover:opacity-85 dark:border-zinc-800 dark:bg-zinc-950/40"
              }`}
            >
              {/* 4:5 Thumbnail */}
              <div className="relative aspect-[4/4.6] w-full overflow-hidden bg-[#F5F5F4] dark:bg-zinc-900">
                <img
                  src={image}
                  alt={product.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />

                {/* Top-Left Pill / Checkbox */}
                <div className="absolute top-2.5 left-2.5">
                  {isCurrent ? (
                    <span className="inline-flex items-center rounded-full bg-zinc-950/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur dark:bg-amber-600">
                      This Item
                    </span>
                  ) : (
                    <button
                      type="button"
                      aria-label={`Include ${product.title} in bundle`}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleId(product._id);
                      }}
                      className={`flex h-6 w-6 items-center justify-center rounded-full border shadow-sm transition-colors ${
                        checked
                          ? "border-zinc-950 bg-zinc-950 text-white dark:border-white dark:bg-white dark:text-zinc-950"
                          : "border-zinc-300 bg-white/95 text-transparent"
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {!isCurrent && (
                  <Link
                    href={`/products/${product.slug}`}
                    onClick={(e) => e.stopPropagation()}
                    title="View product details"
                    aria-label={`View ${product.title}`}
                    className="absolute top-2.5 right-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-zinc-700 shadow-sm opacity-0 transition-opacity group-hover:opacity-100 hover:text-zinc-950 dark:bg-zinc-900/90 dark:text-zinc-200"
                  >
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>

              {/* Card Body */}
              <div className="flex flex-1 flex-col justify-between p-3 space-y-1.5">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 truncate">
                    {product.brand || "Aura Apparel"}
                  </p>
                  <p
                    title={product.title}
                    className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 line-clamp-2 leading-snug mt-0.5"
                  >
                    {product.title}
                  </p>
                </div>
                <p className="text-sm font-bold tabular-nums text-zinc-950 dark:text-white pt-1">
                  {formatBDT(price)}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Right 4 Cols: Bundle Summary Card */}
        <div className="lg:col-span-4 flex flex-col justify-between rounded-2xl border border-zinc-200 bg-zinc-50/80 p-5 space-y-5 dark:border-zinc-800 dark:bg-zinc-950/60">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">
                Look Summary
              </span>
              <span className="rounded-full bg-zinc-200/80 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                {selectedCompanions.length} item{selectedCompanions.length === 1 ? "" : "s"}
              </span>
            </div>

            <div className="divide-y divide-zinc-200/70 dark:divide-zinc-800 text-xs">
              {selectedCompanions.length === 0 ? (
                <p className="py-3 text-zinc-400">
                  Select at least one companion product to add to your bag.
                </p>
              ) : (
                selectedCompanions.map((item) => (
                  <div
                    key={item._id}
                    className="flex items-center justify-between gap-2 py-2"
                  >
                    <span className="text-zinc-600 dark:text-zinc-300 truncate">
                      {item.title}
                    </span>
                    <span className="font-semibold tabular-nums text-zinc-900 dark:text-zinc-100 shrink-0">
                      {formatBDT(getProductPrice(item))}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="space-y-3 pt-3 border-t border-zinc-200 dark:border-zinc-800">
            {bundleDiscountPercent > 0 && (
              <div className="flex items-center justify-between text-xs">
                {isDiscountActive ? (
                  <>
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                      Bundle Discount ({bundleDiscountPercent}% OFF)
                    </span>
                    <span className="font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                      -{formatBDT(bundleSavings)}
                    </span>
                  </>
                ) : (
                  <span className="text-[11px] text-amber-700 dark:text-amber-400 font-medium">
                    Select 2+ items to unlock {bundleDiscountPercent}% bundle discount
                  </span>
                )}
              </div>
            )}

            <div className="flex items-baseline justify-between">
              <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Combined Total
              </span>
              <div className="flex items-baseline gap-2">
                {isDiscountActive && (
                  <span className="text-xs text-zinc-400 line-through tabular-nums">
                    {formatBDT(rawTotal)}
                  </span>
                )}
                <span className="text-2xl font-bold tabular-nums text-zinc-950 dark:text-white">
                  {formatBDT(combinedTotal)}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
              <Truck className="h-3.5 w-3.5 text-amber-600 shrink-0" />
              {combinedTotal >= 2500 ? (
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                  Free nationwide delivery unlocked!
                </span>
              ) : (
                <span>
                  Add {formatBDT(2500 - combinedTotal)} more for free delivery
                </span>
              )}
            </div>

            <button
              type="button"
              disabled={selectedCompanions.length === 0}
              onClick={() => onAddBundle(selectedCompanions, appliedDiscountPercent)}
              className="w-full inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-zinc-950 px-5 text-xs font-bold uppercase tracking-wider text-white shadow-sm hover:bg-zinc-800 active:scale-[0.99] transition-all disabled:opacity-40 disabled:cursor-not-allowed dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
            >
              <ShoppingBag className="h-4 w-4" />
              Add {selectedCompanions.length}{" "}
              {selectedCompanions.length === 1 ? "Item" : "Items"} to Bag
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
