"use client";

import React from "react";
import { Check, X, Eye, Sparkles, Tag } from "lucide-react";

interface LiveProductPreviewProps {
  brandLogo: string;
  title: string;
  brand: string;
  styleId: string;
  subCategory: string;
  gender: string;
  basePrice: number;
  salePrice: number | null;
  isActive: boolean;
  isFeatured: boolean;
  isNewArrival: boolean;
}

export function LiveProductPreview({
  brandLogo,
  title,
  brand,
  styleId,
  subCategory,
  gender,
  basePrice,
  salePrice,
  isActive,
  isFeatured,
  isNewArrival,
}: LiveProductPreviewProps) {
  const identityDone =
    Boolean(brandLogo.trim()) &&
    Boolean(title.trim()) &&
    Boolean(styleId.trim()) &&
    Boolean(brand.trim());
  const pricingDone = basePrice > 0;
  const visibilityDone = true;

  const checklist = [
    { label: "Identity", done: identityDone },
    { label: "Pricing", done: pricingDone },
    { label: "Visibility", done: visibilityDone },
  ];

  const hasDiscount = salePrice !== null && salePrice > 0 && salePrice < basePrice;
  const discountPct =
    hasDiscount && basePrice > 0
      ? Math.round(((basePrice - salePrice!) / basePrice) * 100)
      : 0;
  const displayPrice = hasDiscount ? salePrice! : basePrice;

  return (
    <div className="lg:sticky lg:top-20 space-y-4">
      {/* Completion Checklist */}
      <div className="bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-2xl p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
            Step 1 Checklist
          </h4>
          <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
            {checklist.filter((c) => c.done).length}/{checklist.length} Ready
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {checklist.map((item) => (
            <span
              key={item.label}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium border ${
                item.done
                  ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300"
                  : "bg-slate-50 dark:bg-zinc-800/60 border-slate-200 dark:border-zinc-700 text-slate-500 dark:text-zinc-400"
              }`}
            >
              {item.done ? (
                <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <X className="w-3 h-3 text-slate-400" />
              )}
              <span>{item.label}</span>
            </span>
          ))}
        </div>
      </div>

      {/* Storefront Product Card Preview */}
      <div className="bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-2xl p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <Eye className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-zinc-200">
              Card Preview
            </span>
          </div>
          <span
            className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
              isActive
                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                : "bg-slate-100 text-slate-500 dark:bg-zinc-800 dark:text-zinc-400"
            }`}
          >
            {isActive ? "Active" : "Draft"}
          </span>
        </div>

        <div className="rounded-xl border border-slate-200/80 dark:border-zinc-800 overflow-hidden bg-white dark:bg-zinc-950">
          <div className="relative aspect-[5/4] bg-slate-100 dark:bg-zinc-800 flex items-center justify-center p-6">
            {brandLogo ? (
              <img
                src={brandLogo}
                alt={brand || "Brand logo"}
                className="max-h-20 max-w-[140px] object-contain"
              />
            ) : (
              <span className="text-xs font-semibold uppercase tracking-widest text-slate-400">
                {brand || "BRAND LOGO"}
              </span>
            )}

            <div className="absolute top-2.5 left-2.5 flex flex-col gap-1">
              {hasDiscount && (
                <span className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-semibold">
                  -{discountPct}% OFF
                </span>
              )}
              {isNewArrival && (
                <span className="px-2 py-0.5 rounded bg-slate-900 text-white text-[10px] font-semibold">
                  NEW
                </span>
              )}
              {isFeatured && (
                <span className="px-2 py-0.5 rounded bg-indigo-600 text-white text-[10px] font-semibold inline-flex items-center gap-1">
                  <Sparkles className="w-2.5 h-2.5" /> FEATURED
                </span>
              )}
            </div>
          </div>

          <div className="p-3.5 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-slate-400 font-medium">
              <span className="truncate">{brand || "Brand"}</span>
              <span className="truncate">{gender || "Unisex"}</span>
            </div>
            <h4 className="text-sm font-semibold text-slate-900 dark:text-zinc-100 line-clamp-1">
              {title || "Untitled Apparel Style"}
            </h4>
            <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <Tag className="w-3 h-3" />
              <span>{subCategory || "Apparel"}</span>
              {styleId && <span>&bull; {styleId}</span>}
            </div>
            <div className="flex items-baseline gap-2 pt-1">
              <span className="text-base font-bold text-slate-950 dark:text-white tabular-nums">
                ৳{Number(displayPrice || 0).toLocaleString()}
              </span>
              {hasDiscount && (
                <span className="text-xs text-slate-400 line-through tabular-nums">
                  ৳{Number(basePrice || 0).toLocaleString()}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
