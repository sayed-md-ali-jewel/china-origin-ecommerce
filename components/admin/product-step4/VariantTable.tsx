"use client";

import React, { useState } from "react";
import { Check, ChevronDown, ChevronRight } from "lucide-react";
import { IProductColor, IProductVariant } from "@/types";
import { StockInput } from "./StockInput";
import { SkuCell } from "./SkuCell";
import { PriceOverrideCell } from "./PriceOverrideCell";

interface VariantTableProps {
  colors: IProductColor[];
  variants: IProductVariant[];
  basePrice: number;
  selectedSkus: Set<string>;
  duplicateSkus: Set<string>;
  lowStockThreshold: number;
  onToggleSku: (sku: string) => void;
  onToggleColorGroup: (colorId: string) => void;
  onSetColorGroupStock: (colorId: string, stock: number) => void;
  onUpdateVariant: (sku: string, field: keyof IProductVariant, value: any) => void;
}

export function VariantTable({
  colors,
  variants,
  basePrice,
  selectedSkus,
  duplicateSkus,
  lowStockThreshold,
  onToggleSku,
  onToggleColorGroup,
  onSetColorGroupStock,
  onUpdateVariant,
}: VariantTableProps) {
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [showAllLarge, setShowAllLarge] = useState(false);

  if (variants.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-neutral-200 py-12 text-center text-sm text-neutral-500 dark:border-zinc-800 dark:text-zinc-400">
        No variants match your current filters.
      </div>
    );
  }

  // Group variants by color
  const grouped = colors
    .map((color) => {
      const cid = color._id || color.name;
      const items = variants.filter(
        (v) =>
          v.colorId === cid ||
          v.colorId.trim().toLowerCase() === color.name.trim().toLowerCase()
      );
      return { color, cid, items };
    })
    .filter((g) => g.items.length > 0);

  // Fallback for any orphan variants
  const groupedSkus = new Set(grouped.flatMap((g) => g.items.map((i) => i.sku)));
  const orphanVariants = variants.filter((v) => !groupedSkus.has(v.sku));
  if (orphanVariants.length > 0) {
    grouped.push({
      color: { name: "Other", hex: "#9ca3af", images: [], order: 999 },
      cid: "__other__",
      items: orphanVariants,
    });
  }

  const isLargeDataset = variants.length > 100 && !showAllLarge;
  const useScrollContainer = variants.length > 30;
  let renderedRowCount = 0;

  return (
    <div className="space-y-2">
      <div
        className={`rounded-[10px] border border-[#E8EAEF] dark:border-zinc-800 overflow-x-auto bg-white dark:bg-zinc-950 ${
          useScrollContainer ? "max-h-[580px] overflow-y-auto" : ""
        }`}
      >
        <table className="w-full border-collapse text-left text-xs">
          <thead className="sticky top-0 z-10 border-b border-[#E8EAEF] bg-slate-50 dark:border-zinc-800 dark:bg-zinc-900">
            <tr>
              <th className="w-10 px-3 py-2.5">
                <span className="sr-only">Select</span>
              </th>
              <th className="px-3 py-2.5 text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                Size
              </th>
              <th className="px-3 py-2.5 text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                SKU
              </th>
              <th className="px-3 py-2.5 text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                Stock units
              </th>
              <th className="px-3 py-2.5 text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                Price override
              </th>
              <th className="px-4 py-2.5 text-right text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                Resolved price
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[#E8EAEF] bg-white dark:divide-zinc-800 dark:bg-zinc-950">
            {grouped.map(({ color, cid, items }) => {
              if (isLargeDataset && renderedRowCount >= 100) return null;

              const isCollapsed = Boolean(collapsedGroups[cid]);
              const totalUnits = items.reduce((sum, v) => sum + (v.stock || 0), 0);
              const allGroupSelected = items.every((v) => selectedSkus.has(v.sku));

              return (
                <React.Fragment key={cid}>
                  {/* Collapsible Color Group Header */}
                  <tr className="bg-neutral-50/80 dark:bg-zinc-900/80">
                    <td className="px-3 py-2.5">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={allGroupSelected}
                        onClick={() => onToggleColorGroup(cid)}
                        aria-label={`Select all ${color.name} variants`}
                        className={`w-[18px] h-[18px] rounded-[5px] border inline-flex items-center justify-center transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                          allGroupSelected
                            ? "border-indigo-600 bg-indigo-600 text-white"
                            : "border-slate-300 bg-white hover:border-indigo-400 dark:border-zinc-600 dark:bg-zinc-900"
                        }`}
                      >
                        {allGroupSelected && <Check className="w-3 h-3 stroke-[3]" />}
                      </button>
                    </td>
                    <td colSpan={5} className="px-3 py-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setCollapsedGroups((prev) => ({
                              ...prev,
                              [cid]: !isCollapsed,
                            }))
                          }
                          className="inline-flex items-center gap-2 text-left"
                        >
                          {isCollapsed ? (
                            <ChevronRight className="h-4 w-4 text-neutral-400" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-neutral-400" />
                          )}
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-black/15"
                            style={{ backgroundColor: color.hex || "#d4d4d8" }}
                          />
                          <span className="text-xs font-semibold text-neutral-900 dark:text-zinc-100">
                            {color.name}
                          </span>
                          <span className="text-[11px] font-medium text-neutral-500 dark:text-zinc-400">
                            {items.length} {items.length === 1 ? "size" : "sizes"} ·{" "}
                            {totalUnits.toLocaleString()} units
                          </span>
                        </button>

                        <div className="flex items-center gap-1">
                          <span className="text-[11px] text-neutral-400 mr-1">
                            Set group:
                          </span>
                          {[0, 25, 50].map((qty) => (
                            <button
                              key={qty}
                              type="button"
                              onClick={() => onSetColorGroupStock(cid, qty)}
                              className="rounded-md border border-neutral-200 bg-white px-2 py-0.5 text-[11px] font-medium text-neutral-600 hover:border-indigo-300 hover:text-indigo-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                            >
                              {qty}
                            </button>
                          ))}
                        </div>
                      </div>
                    </td>
                  </tr>

                  {!isCollapsed &&
                    items.map((v) => {
                      if (isLargeDataset && renderedRowCount >= 100) return null;
                      renderedRowCount += 1;

                      const hasOverride =
                        v.priceOverride !== null && v.priceOverride !== undefined;
                      const resolvedPrice = hasOverride
                        ? (v.priceOverride as number)
                        : basePrice;

                      return (
                        <tr
                          key={v.sku}
                          className={`h-12 transition-colors hover:bg-neutral-50/70 dark:hover:bg-zinc-900/50 ${
                            selectedSkus.has(v.sku)
                              ? "bg-indigo-50/40 dark:bg-indigo-950/20"
                              : ""
                          }`}
                        >
                          <td className="px-3 py-2">
                            <input
                              type="checkbox"
                              checked={selectedSkus.has(v.sku)}
                              onChange={() => onToggleSku(v.sku)}
                              aria-label={`Select ${v.sku}`}
                              className="h-4 w-4 rounded border-neutral-300 text-indigo-600 focus:ring-indigo-500"
                            />
                          </td>

                          <td className="px-3 py-2 font-semibold text-neutral-900 dark:text-zinc-100">
                            <span className="inline-flex items-center rounded-md border border-neutral-200 bg-neutral-50 px-2 py-0.5 text-xs font-semibold dark:border-zinc-700 dark:bg-zinc-800">
                              {v.size}
                            </span>
                          </td>

                          <td className="px-3 py-2">
                            <SkuCell
                              sku={v.sku}
                              isDuplicate={duplicateSkus.has(v.sku.trim().toUpperCase())}
                              onChange={(nextSku) => onUpdateVariant(v.sku, "sku", nextSku)}
                            />
                          </td>

                          <td className="px-3 py-2">
                            <StockInput
                              compact
                              showStatusPill
                              value={v.stock || 0}
                              lowStockThreshold={lowStockThreshold}
                              onChange={(nextStock) =>
                                onUpdateVariant(v.sku, "stock", nextStock)
                              }
                              ariaLabel={`Stock for ${v.sku}`}
                            />
                          </td>

                          <td className="px-3 py-2">
                            <PriceOverrideCell
                              priceOverride={v.priceOverride}
                              basePrice={basePrice}
                              onChange={(nextPrice) =>
                                onUpdateVariant(v.sku, "priceOverride", nextPrice)
                              }
                            />
                          </td>

                          <td className="px-4 py-2 text-right tabular-nums">
                            <div className="inline-flex items-baseline gap-1.5">
                              {hasOverride && resolvedPrice !== basePrice && (
                                <span className="text-[11px] text-neutral-400 line-through">
                                  ৳{Number(basePrice || 0).toLocaleString()}
                                </span>
                              )}
                              <span className="text-sm font-bold text-neutral-900 dark:text-zinc-100">
                                ৳{Number(resolvedPrice || 0).toLocaleString()}
                              </span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {isLargeDataset && (
        <div className="flex items-center justify-between rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-2.5 text-xs text-neutral-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
          <span>Showing first 100 of {variants.length} SKUs for fast editing.</span>
          <button
            type="button"
            onClick={() => setShowAllLarge(true)}
            className="font-semibold text-indigo-600 hover:text-indigo-700"
          >
            Show all {variants.length} rows
          </button>
        </div>
      )}
    </div>
  );
}
