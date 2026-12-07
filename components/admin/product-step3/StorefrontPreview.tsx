"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, AlertCircle, Image as ImageIcon, Eye } from "lucide-react";
import { IProductColor, IProductSize, IProductVariant } from "@/types";

interface StorefrontPreviewProps {
  title: string;
  styleId: string;
  basePrice: number;
  colors: IProductColor[];
  sizes: IProductSize[];
  variants: IProductVariant[];
}

export default function StorefrontPreview({
  title,
  styleId,
  basePrice,
  colors,
  sizes,
  variants,
}: StorefrontPreviewProps) {
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [selectedSizeIdx, setSelectedSizeIdx] = useState(0);

  useEffect(() => {
    if (selectedColorIdx >= colors.length) {
      setSelectedColorIdx(0);
    }
  }, [colors.length, selectedColorIdx]);

  useEffect(() => {
    if (selectedSizeIdx >= sizes.length) {
      setSelectedSizeIdx(0);
    }
  }, [sizes.length, selectedSizeIdx]);

  const activeColor = colors[selectedColorIdx] || colors[0];
  const activeSize = sizes[selectedSizeIdx] || sizes[0];
  const fallbackImage = colors.find((c) => c.images?.[0])?.images?.[0] || "";
  const displayImage = activeColor?.images?.[0] || fallbackImage;

  const displayPrice =
    activeSize?.priceOverride !== null && activeSize?.priceOverride !== undefined
      ? activeSize.priceOverride
      : activeColor?.priceOverride !== null && activeColor?.priceOverride !== undefined
      ? activeColor.priceOverride
      : basePrice;

  const colorsWithImage = colors.filter((c) => Boolean(c.images?.[0]?.trim())).length;
  const hasColors = colors.length > 0 && colors.every((c) => c.name.trim() !== "");
  const hasSizes = sizes.length > 0 && sizes.every((s) => s.name.trim() !== "");
  const allImagesPresent = colors.length > 0 && colorsWithImage === colors.length;

  return (
    <div className="lg:sticky lg:top-6 space-y-4">
      <div className="rounded-2xl border border-neutral-200/90 bg-white shadow-xs overflow-hidden">
        <div className="flex items-center justify-between border-b border-neutral-100 px-4 py-3 bg-neutral-50/70">
          <div className="flex items-center gap-2">
            <Eye className="h-4 w-4 text-neutral-500" />
            <span className="text-xs font-semibold text-neutral-800">
              Storefront Preview
            </span>
          </div>
          <span className="text-[11px] font-medium text-neutral-400">Live Card</span>
        </div>

        <div className="p-4 space-y-3.5">
          <div className="relative aspect-[4/4.2] w-full overflow-hidden rounded-xl border border-neutral-200/80 bg-neutral-100 flex items-center justify-center">
            {displayImage ? (
              <img
                src={displayImage}
                alt={activeColor?.name || title || "Preview"}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex flex-col items-center gap-1.5 text-neutral-400">
                <ImageIcon className="h-8 w-8 stroke-[1.5]" />
                <span className="text-xs">No color image yet</span>
              </div>
            )}
            {activeColor?.name && (
              <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full bg-white/95 backdrop-blur px-2.5 py-1 text-[11px] font-medium text-neutral-800 shadow-xs">
                <span
                  className="h-2.5 w-2.5 rounded-full border border-black/15"
                  style={{ backgroundColor: activeColor.hex || "#d4d4d8" }}
                />
                {activeColor.name}
              </span>
            )}
          </div>

          <div>
            <div className="flex items-start justify-between gap-2">
              <h4 className="text-sm font-semibold text-neutral-900 line-clamp-1">
                {title?.trim() || "Untitled Apparel Style"}
              </h4>
              <span className="text-sm font-semibold text-neutral-900 shrink-0">
                ৳{Number(displayPrice || 0).toLocaleString()}
              </span>
            </div>
            {styleId && (
              <p className="mt-0.5 font-mono text-[11px] text-neutral-400">{styleId}</p>
            )}
          </div>

          {colors.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-medium text-neutral-500">
                Color: <span className="text-neutral-800">{activeColor?.name || "—"}</span>
              </p>
              <div className="flex flex-wrap gap-1.5">
                {colors.map((c, idx) => (
                  <button
                    key={`${c.name}-${idx}`}
                    type="button"
                    onClick={() => setSelectedColorIdx(idx)}
                    title={c.name || `Color ${idx + 1}`}
                    className={`h-6 w-6 rounded-full border transition-all ${
                      idx === selectedColorIdx
                        ? "ring-2 ring-neutral-900 ring-offset-2 border-black/20"
                        : "border-black/15 hover:scale-105"
                    }`}
                    style={{ backgroundColor: c.hex || "#e4e4e7" }}
                  />
                ))}
              </div>
            </div>
          )}

          {sizes.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-medium text-neutral-500">
                Size: <span className="text-neutral-800">{activeSize?.name || "—"}</span>
              </p>
              <div className="flex flex-wrap gap-1.5">
                {sizes.map((s, idx) => (
                  <button
                    key={`${s.name}-${idx}`}
                    type="button"
                    onClick={() => setSelectedSizeIdx(idx)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-all ${
                      idx === selectedSizeIdx
                        ? "border-neutral-900 bg-neutral-900 text-white"
                        : "border-neutral-200 bg-white text-neutral-700 hover:border-neutral-300"
                    }`}
                  >
                    {s.name || "?"}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="border-t border-neutral-100 bg-neutral-50/70 px-4 py-3 space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
            Variant Readiness
          </p>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="flex items-center gap-1.5">
              {hasColors ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="h-3.5 w-3.5 text-amber-500 shrink-0" />
              )}
              <span className="text-neutral-700">
                Colors <strong className="text-neutral-900">{colors.length}</strong>
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {hasSizes ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="h-3.5 w-3.5 text-amber-500 shrink-0" />
              )}
              <span className="text-neutral-700">
                Sizes <strong className="text-neutral-900">{sizes.length}</strong>
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {allImagesPresent ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="h-3.5 w-3.5 text-amber-500 shrink-0" />
              )}
              <span className="text-neutral-700">
                Images{" "}
                <strong className="text-neutral-900">
                  {colorsWithImage}/{colors.length}
                </strong>
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {variants.length > 0 ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="h-3.5 w-3.5 text-amber-500 shrink-0" />
              )}
              <span className="text-neutral-700">
                SKUs <strong className="text-neutral-900">{variants.length}</strong>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
