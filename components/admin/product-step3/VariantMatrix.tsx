"use client";

import React, { useState } from "react";
import { Grid3X3, ChevronDown, ChevronUp, Check, Minus } from "lucide-react";
import { IProductColor, IProductSize, IProductVariant } from "@/types";
import { SectionCard } from "../product-step2/SectionCard";

interface VariantMatrixProps {
  colors: IProductColor[];
  sizes: IProductSize[];
  variants: IProductVariant[];
  basePrice: number;
  onToggleVariant: (color: IProductColor, sizeName: string) => void;
  onIncludeAll: () => void;
}

export default function VariantMatrix({
  colors,
  sizes,
  variants,
  basePrice,
  onToggleVariant,
  onIncludeAll,
}: VariantMatrixProps) {
  const [expanded, setExpanded] = useState(false);

  const validColors = colors.filter((c) => c.name.trim() !== "");
  const validSizes = sizes.filter((s) => s.name.trim() !== "");
  const totalPossible = validColors.length * validSizes.length;

  const findVariant = (color: IProductColor, sizeName: string) =>
    variants.find(
      (v) =>
        (v.colorId === color._id ||
          v.colorId.trim().toLowerCase() === color.name.trim().toLowerCase()) &&
        v.size.trim().toLowerCase() === sizeName.trim().toLowerCase()
    );

  const resolvePrice = (color: IProductColor, size: IProductSize, variant?: IProductVariant) => {
    if (variant?.priceOverride !== null && variant?.priceOverride !== undefined) {
      return variant.priceOverride;
    }
    if (size.priceOverride !== null && size.priceOverride !== undefined) {
      return size.priceOverride;
    }
    if (color.priceOverride !== null && color.priceOverride !== undefined) {
      return color.priceOverride;
    }
    return basePrice;
  };

  return (
    <SectionCard
      icon={<Grid3X3 className="h-4 w-4 text-indigo-600" />}
      iconBgClass="bg-indigo-50"
      title="SKU Variant Matrix"
      helperText="Preview every Color × Size combination. Click any cell to include or exclude it."
      badge={
        <span className="inline-flex items-center rounded-full bg-neutral-100 px-2.5 py-0.5 text-[11px] font-medium text-neutral-700">
          {variants.length} / {totalPossible} active
        </span>
      }
      action={
        <div className="flex items-center gap-2">
          {variants.length < totalPossible && (
            <button
              type="button"
              onClick={onIncludeAll}
              className="rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
            >
              Include all
            </button>
          )}
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
          >
            {expanded ? (
              <>
                Collapse
                <ChevronUp className="h-3.5 w-3.5" />
              </>
            ) : (
              <>
                Inspect Matrix
                <ChevronDown className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </div>
      }
    >
      {!expanded ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-200/80 bg-neutral-50/70 px-4 py-3 text-xs text-neutral-600">
          <div>
            <span className="font-semibold text-neutral-900">{validColors.length}</span>{" "}
            {validColors.length === 1 ? "color" : "colors"} ×{" "}
            <span className="font-semibold text-neutral-900">{validSizes.length}</span>{" "}
            {validSizes.length === 1 ? "size" : "sizes"} ={" "}
            <span className="font-semibold text-neutral-900">{variants.length}</span> active SKU
            {variants.length === 1 ? "" : "s"}.
          </div>
          {totalPossible > 0 && variants.length < totalPossible && (
            <span className="text-[11px] font-medium text-amber-700">
              {totalPossible - variants.length} combination
              {totalPossible - variants.length === 1 ? "" : "s"} excluded
            </span>
          )}
        </div>
      ) : totalPossible === 0 ? (
        <div className="rounded-xl border border-dashed border-neutral-200 py-8 text-center text-xs text-neutral-500">
          Add at least one color and one size above to preview the SKU matrix.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-neutral-200">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-neutral-200 bg-neutral-50">
                <th className="px-3.5 py-2.5 font-semibold text-neutral-700 sticky left-0 z-20 bg-neutral-50 border-r border-neutral-200/80 min-w-[150px]">
                  Color / Size
                </th>
                {validSizes.map((size) => (
                  <th
                    key={size.name}
                    className="px-3 py-2.5 text-center font-semibold text-neutral-700 whitespace-nowrap"
                  >
                    {size.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 bg-white">
              {validColors.map((color) => (
                <tr key={color.name} className="hover:bg-neutral-50/50">
                  <td className="px-3.5 py-2.5 font-medium text-neutral-900 whitespace-nowrap sticky left-0 z-10 bg-white border-r border-neutral-100 min-w-[150px]">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-black/10 shrink-0"
                        style={{ backgroundColor: color.hex || "#d4d4d8" }}
                      />
                      <span>{color.name}</span>
                    </div>
                  </td>
                  {validSizes.map((size) => {
                    const activeVariant = findVariant(color, size.name);
                    const isIncluded = Boolean(activeVariant);
                    const price = resolvePrice(color, size, activeVariant);

                    return (
                      <td key={`${color.name}-${size.name}`} className="p-1.5 text-center">
                        <button
                          type="button"
                          onClick={() => onToggleVariant(color, size.name)}
                          title={
                            isIncluded
                              ? `Click to exclude ${color.name} / ${size.name}`
                              : `Click to include ${color.name} / ${size.name}`
                          }
                          className={`inline-flex w-full min-w-[74px] flex-col items-center justify-center rounded-lg border px-2 py-1.5 transition-all ${
                            isIncluded
                              ? "border-emerald-200 bg-emerald-50/70 text-emerald-900 hover:bg-emerald-100/70"
                              : "border-dashed border-neutral-200 bg-neutral-50/50 text-neutral-400 hover:border-neutral-300 hover:text-neutral-600"
                          }`}
                        >
                          <span className="flex items-center gap-1 text-[11px] font-semibold">
                            {isIncluded ? (
                              <>
                                <Check className="h-3 w-3 text-emerald-600" />
                                {price > 0 ? `৳${price.toLocaleString()}` : "Included"}
                              </>
                            ) : (
                              <>
                                <Minus className="h-3 w-3" />
                                Off
                              </>
                            )}
                          </span>
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </SectionCard>
  );
}
