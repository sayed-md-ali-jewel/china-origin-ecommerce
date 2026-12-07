"use client";

import React, { useState } from "react";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { IProductColor, IProductSize, IProductVariant } from "@/types";
import { StockInput } from "./StockInput";

interface VariantGridProps {
  colors: IProductColor[];
  sizes: IProductSize[];
  variants: IProductVariant[];
  basePrice?: number;
  selectedSkus: Set<string>;
  lowStockThreshold: number;
  onToggleColorGroup: (colorId: string) => void;
  onUpdateStock: (sku: string, nextStock: number) => void;
}

export function VariantGrid({
  colors,
  sizes,
  variants,
  basePrice = 0,
  selectedSkus,
  lowStockThreshold,
  onToggleColorGroup,
  onUpdateStock,
}: VariantGridProps) {
  const [expandedMobile, setExpandedMobile] = useState<Record<string, boolean>>({});

  const findVariant = (color: IProductColor, sizeName: string) => {
    const cid = color._id || color.name;
    return variants.find(
      (v) =>
        (v.colorId === cid ||
          v.colorId.trim().toLowerCase() === color.name.trim().toLowerCase()) &&
        v.size.trim().toLowerCase() === sizeName.trim().toLowerCase()
    );
  };

  const visibleColors = colors.filter((c) =>
    sizes.some((s) => Boolean(findVariant(c, s.name)))
  );
  const visibleSizes = sizes.filter((s) =>
    colors.some((c) => Boolean(findVariant(c, s.name)))
  );

  const handleCellKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    rIdx: number,
    cIdx: number
  ) => {
    let targetR = rIdx;
    let targetC = cIdx;
    if (e.key === "ArrowRight") targetC += 1;
    else if (e.key === "ArrowLeft") targetC -= 1;
    else if (e.key === "ArrowDown" || e.key === "Enter") targetR += 1;
    else if (e.key === "ArrowUp") targetR -= 1;
    else return;

    const nextId = `matrix-cell-${targetR}-${targetC}`;
    const el = document.getElementById(nextId) as HTMLInputElement | null;
    if (el) {
      e.preventDefault();
      el.focus();
      el.select();
    }
  };

  if (visibleColors.length === 0 || visibleSizes.length === 0) {
    return (
      <div className="rounded-[10px] border border-dashed border-[#E8EAEF] py-12 text-center text-sm text-slate-500 dark:border-zinc-800 dark:text-zinc-400">
        No variants match your current filters.
      </div>
    );
  }

  const sizeColumnTotals = visibleSizes.map((size) =>
    visibleColors.reduce((sum, color) => {
      const v = findVariant(color, size.name);
      return sum + (v?.stock || 0);
    }, 0)
  );
  const grandTotal = sizeColumnTotals.reduce((sum, n) => sum + n, 0);

  return (
    <>
      {/* Desktop Matrix Grid */}
      <div className="hidden md:block overflow-x-auto rounded-[10px] border border-[#E8EAEF] dark:border-zinc-800 bg-white dark:bg-zinc-950">
        <table className="w-full table-fixed border-collapse text-left text-xs">
          <thead className="sticky top-0 z-20 bg-slate-50 border-b border-[#E8EAEF] dark:bg-zinc-900 dark:border-zinc-800">
            <tr>
              <th className="w-[150px] px-3 py-2.5 text-[11px] font-medium text-slate-500 dark:text-zinc-400 sticky left-0 z-30 bg-slate-50 dark:bg-zinc-900 border-r border-[#E8EAEF] dark:border-zinc-800">
                Color / size
              </th>
              {visibleSizes.map((size) => (
                <th
                  key={size.name}
                  className="px-2 py-2.5 text-center text-[11px] font-medium text-slate-500 dark:text-zinc-400 whitespace-nowrap"
                >
                  {size.name}
                </th>
              ))}
              <th className="w-16 px-3 py-2.5 text-right text-[11px] font-medium text-slate-500 dark:text-zinc-400 whitespace-nowrap">
                Total
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8EAEF] bg-white dark:divide-zinc-800 dark:bg-zinc-950">
            {visibleColors.map((color, rIdx) => {
              const cid = color._id || color.name;
              const rowVariants = visibleSizes
                .map((s) => findVariant(color, s.name))
                .filter(Boolean) as IProductVariant[];
              const rowTotal = rowVariants.reduce((sum, v) => sum + (v.stock || 0), 0);
              const allRowSelected =
                rowVariants.length > 0 && rowVariants.every((v) => selectedSkus.has(v.sku));

              return (
                <tr
                  key={cid}
                  className="h-[44px] hover:bg-slate-50/70 dark:hover:bg-zinc-900/50 transition-colors"
                >
                  <td className="w-[150px] px-3 py-1.5 sticky left-0 z-10 bg-white dark:bg-zinc-950 border-r border-[#E8EAEF] dark:border-zinc-800">
                    <div className="flex items-center gap-2 min-w-0">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={allRowSelected}
                        onClick={() => onToggleColorGroup(cid)}
                        aria-label={`Select all ${color.name} sizes`}
                        className={`w-[18px] h-[18px] rounded-[5px] border inline-flex items-center justify-center transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                          allRowSelected
                            ? "border-indigo-600 bg-indigo-600 text-white"
                            : "border-slate-300 bg-white hover:border-indigo-400 dark:border-zinc-600 dark:bg-zinc-900"
                        }`}
                      >
                        {allRowSelected && <Check className="w-3 h-3 stroke-[3]" />}
                      </button>
                      <span
                        className="h-3 w-3 rounded-full shadow-[inset_0_0_0_1px_rgba(0,0,0,0.18)] shrink-0"
                        style={{ backgroundColor: color.hex || "#d4d4d8" }}
                      />
                      <p className="font-medium text-slate-900 dark:text-zinc-100 truncate">
                        {color.name}
                      </p>
                    </div>
                  </td>

                  {visibleSizes.map((size, cIdx) => {
                    const variant = findVariant(color, size.name);
                    if (!variant) {
                      return (
                        <td key={`${cid}-${size.name}`} className="px-2 py-1.5 text-center">
                          <span className="text-slate-300 dark:text-zinc-700">—</span>
                        </td>
                      );
                    }
                    const hasOverride =
                      variant.priceOverride !== null &&
                      variant.priceOverride !== undefined;
                    const resolvedPrice = hasOverride
                      ? Number(variant.priceOverride)
                      : basePrice;
                    return (
                      <td key={variant.sku} className="px-2 py-1.5 text-center">
                        <div className="inline-flex flex-col items-center gap-0.5">
                          <StockInput
                            compact
                            inputId={`matrix-cell-${rIdx}-${cIdx}`}
                            value={variant.stock || 0}
                            lowStockThreshold={lowStockThreshold}
                            onChange={(next) => onUpdateStock(variant.sku, next)}
                            onKeyDown={(e) => handleCellKeyDown(e, rIdx, cIdx)}
                            ariaLabel={`${color.name} ${size.name} stock`}
                          />
                          <span
                            className={`text-[10px] tabular-nums leading-tight ${
                              hasOverride
                                ? "font-semibold text-indigo-600 dark:text-indigo-400"
                                : "text-slate-400 dark:text-zinc-500"
                            }`}
                          >
                            ৳{resolvedPrice.toLocaleString()}
                          </span>
                        </div>
                      </td>
                    );
                  })}

                  <td className="w-16 px-3 py-1.5 text-right font-semibold tabular-nums text-slate-700 dark:text-zinc-300">
                    {rowTotal.toLocaleString()}
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot className="border-t border-[#E8EAEF] bg-slate-50/80 dark:border-zinc-800 dark:bg-zinc-900">
            <tr className="h-[40px]">
              <td className="w-[150px] px-3 py-2 text-xs font-semibold text-slate-700 dark:text-zinc-200 sticky left-0 z-10 bg-slate-50 dark:bg-zinc-900 border-r border-[#E8EAEF] dark:border-zinc-800">
                Total
              </td>
              {sizeColumnTotals.map((colTotal, idx) => (
                <td
                  key={visibleSizes[idx]?.name || idx}
                  className="px-2 py-2 text-center text-xs font-medium tabular-nums text-slate-600 dark:text-zinc-300"
                >
                  {colTotal.toLocaleString()}
                </td>
              ))}
              <td className="w-16 px-3 py-2 text-right text-xs font-bold tabular-nums text-slate-900 dark:text-zinc-100">
                {grandTotal.toLocaleString()}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Mobile Color Accordions */}
      <div className="md:hidden space-y-2.5">
        {visibleColors.map((color) => {
          const cid = color._id || color.name;
          const rowVariants = visibleSizes
            .map((s) => findVariant(color, s.name))
            .filter(Boolean) as IProductVariant[];
          const rowTotal = rowVariants.reduce((sum, v) => sum + (v.stock || 0), 0);
          const isOpen = expandedMobile[cid] ?? true;

          return (
            <div
              key={cid}
              className="rounded-xl border border-neutral-200 bg-white overflow-hidden dark:border-zinc-800 dark:bg-zinc-900"
            >
              <button
                type="button"
                onClick={() =>
                  setExpandedMobile((prev) => ({ ...prev, [cid]: !isOpen }))
                }
                className="flex w-full items-center justify-between px-4 py-3 text-left bg-neutral-50/70 dark:bg-zinc-800/40"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="h-4 w-4 rounded-full border border-black/15"
                    style={{ backgroundColor: color.hex || "#d4d4d8" }}
                  />
                  <span className="text-sm font-semibold text-neutral-900 dark:text-zinc-100">
                    {color.name}
                  </span>
                  <span className="text-xs text-neutral-500 dark:text-zinc-400">
                    {rowVariants.length} sizes · {rowTotal} units
                  </span>
                </div>
                {isOpen ? (
                  <ChevronUp className="h-4 w-4 text-neutral-400" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-neutral-400" />
                )}
              </button>

              {isOpen && (
                <div className="divide-y divide-neutral-100 dark:divide-zinc-800">
                  {rowVariants.map((variant) => (
                    <div
                      key={variant.sku}
                      className="flex items-center justify-between px-4 py-2.5"
                    >
                      <div>
                        <span className="text-sm font-semibold text-neutral-900 dark:text-zinc-100">
                          Size {variant.size}
                        </span>
                        <p className="font-mono text-[11px] text-neutral-400">
                          {variant.sku}
                        </p>
                      </div>
                      <StockInput
                        compact
                        value={variant.stock || 0}
                        lowStockThreshold={lowStockThreshold}
                        onChange={(next) => onUpdateStock(variant.sku, next)}
                        ariaLabel={`${color.name} ${variant.size} stock`}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
