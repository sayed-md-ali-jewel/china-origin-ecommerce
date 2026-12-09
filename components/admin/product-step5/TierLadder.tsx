"use client";

import React, { useState } from "react";
import { Plus, Trash2, AlertTriangle, Sparkles, Copy } from "lucide-react";
import { IBulkTierDiscount } from "@/types";
import { computeTierRows } from "./b2bMath";

interface TierLadderProps {
  tiers: IBulkTierDiscount[];
  retailPrice: number;
  costPrice: number;
  moq: number;
  onUpdateTier: (index: number, field: keyof IBulkTierDiscount, value: number) => void;
  onAddTier: () => void;
  onDuplicateLast: () => void;
  onApplyPreset: (preset: IBulkTierDiscount[]) => void;
  onRemoveTier: (index: number) => void;
}

const PRESETS: { label: string; tiers: IBulkTierDiscount[] }[] = [
  {
    label: "Standard (10/5%, 50/12%, 100/20%)",
    tiers: [
      { minQty: 10, discountPercent: 5 },
      { minQty: 50, discountPercent: 12 },
      { minQty: 100, discountPercent: 20 },
    ],
  },
  {
    label: "Conservative (10/5%, 50/10%, 100/15%)",
    tiers: [
      { minQty: 10, discountPercent: 5 },
      { minQty: 50, discountPercent: 10 },
      { minQty: 100, discountPercent: 15 },
    ],
  },
  {
    label: "High Volume (25/8%, 100/15%, 250/25%)",
    tiers: [
      { minQty: 25, discountPercent: 8 },
      { minQty: 100, discountPercent: 15 },
      { minQty: 250, discountPercent: 25 },
    ],
  },
];

export function TierLadder({
  tiers,
  retailPrice,
  costPrice,
  moq,
  onUpdateTier,
  onAddTier,
  onDuplicateLast,
  onApplyPreset,
  onRemoveTier,
}: TierLadderProps) {
  const [discountMode, setDiscountMode] = useState<"percent" | "fixed">("percent");
  const [presetsOpen, setPresetsOpen] = useState(false);

  const rows = computeTierRows(tiers, retailPrice, costPrice, moq);

  const badgeColor = (discount: number) => {
    if (discount >= 20) return "bg-indigo-700 text-white";
    if (discount >= 10) return "bg-indigo-500 text-white";
    return "bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200";
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-xs font-semibold text-neutral-800 dark:text-zinc-100">
            Volume Discount Tiers ({tiers.length})
          </h4>
          <p className="text-[11px] text-neutral-500 dark:text-zinc-400">
            Auto-sorted by quantity. Ranges update automatically.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* % vs Fixed BDT toggle */}
          <div className="inline-flex h-8 items-center rounded-[6px] border border-[#E8EAEF] bg-slate-100/80 p-0.5 text-[11px] dark:border-zinc-700 dark:bg-zinc-800">
            <button
              type="button"
              onClick={() => setDiscountMode("percent")}
              className={`h-7 rounded-[5px] px-2.5 font-medium transition-colors ${
                discountMode === "percent"
                  ? "bg-white text-slate-900 dark:bg-zinc-900 dark:text-zinc-100"
                  : "text-slate-500 dark:text-zinc-400"
              }`}
            >
              % Off
            </button>
            <button
              type="button"
              onClick={() => setDiscountMode("fixed")}
              className={`h-7 rounded-[5px] px-2.5 font-medium transition-colors ${
                discountMode === "fixed"
                  ? "bg-white text-slate-900 dark:bg-zinc-900 dark:text-zinc-100"
                  : "text-slate-500 dark:text-zinc-400"
              }`}
            >
              Fixed ৳/pc
            </button>
          </div>

          {/* Quick presets */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setPresetsOpen((p) => !p)}
              className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[#E8EAEF] bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 transition-colors"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
              Presets
            </button>
            {presetsOpen && (
              <div className="absolute right-0 top-full z-30 mt-1.5 w-64 rounded-[10px] border border-[#E8EAEF] bg-white p-1.5 shadow-lg dark:border-zinc-700 dark:bg-zinc-900">
                {PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      onApplyPreset(p.tiers);
                      setPresetsOpen(false);
                    }}
                    className="w-full rounded-[6px] px-2.5 py-2 text-left text-xs text-slate-700 hover:bg-slate-50 dark:text-zinc-200 dark:hover:bg-zinc-800"
                  >
                    {p.label}
                  </button>
                ))}
                {tiers.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onDuplicateLast();
                      setPresetsOpen(false);
                    }}
                    className="mt-1 flex w-full items-center gap-1.5 border-t border-slate-100 px-2.5 py-2 text-left text-xs font-medium text-indigo-600 hover:bg-indigo-50/60 dark:border-zinc-800 dark:text-indigo-400"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Duplicate last tier
                  </button>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onAddTier}
            className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-indigo-600 px-3 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Tier
          </button>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-[10px] border border-dashed border-[#E8EAEF] py-8 text-center text-xs text-slate-500 dark:border-zinc-800 dark:text-zinc-400">
          No discount tiers yet. Click &ldquo;Add Tier&rdquo; or pick a preset above.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-[10px] border border-[#E8EAEF] dark:border-zinc-800 bg-white dark:bg-zinc-950">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#E8EAEF] bg-slate-50 text-[11px] font-medium text-slate-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                <th className="px-3 py-2.5">Tier</th>
                <th className="px-3 py-2.5">Min Qty / Range</th>
                <th className="px-3 py-2.5">
                  {discountMode === "percent" ? "Discount %" : "Fixed Unit ৳"}
                </th>
                <th className="px-3 py-2.5">Unit Price</th>
                <th className="px-3 py-2.5">Total at Start</th>
                <th className="px-3 py-2.5 text-right">Savings vs Retail</th>
                <th className="w-10 px-2 py-2.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 bg-white dark:divide-zinc-800/80 dark:bg-zinc-950">
              {rows.map((row) => (
                <React.Fragment key={`${row.originalIndex}-${row.tierNumber}`}>
                  <tr
                    className={`transition-colors hover:bg-neutral-50/70 dark:hover:bg-zinc-900/50 ${
                      row.hasError ? "bg-red-50/40 dark:bg-red-950/15" : ""
                    }`}
                  >
                    <td className="px-3 py-2.5">
                      <span
                        className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-bold ${badgeColor(
                          row.discountPercent
                        )}`}
                      >
                        Tier {row.tierNumber}
                      </span>
                    </td>

                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-indigo-600 transition-colors">
                          <input
                            type="number"
                            min={1}
                            value={row.minQty === 0 ? "" : row.minQty}
                            placeholder="0"
                            onChange={(e) =>
                              onUpdateTier(
                                row.originalIndex,
                                "minQty",
                                e.target.value === ""
                                  ? 0
                                  : Math.max(0, parseInt(e.target.value, 10) || 0)
                              )
                            }
                            aria-label={`Tier ${row.tierNumber} minimum quantity`}
                            className="h-8 w-20 !bg-transparent !border-0 !ring-0 pl-2.5 pr-7 text-xs font-semibold tabular-nums focus:!outline-none dark:text-zinc-100"
                          />
                          <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-neutral-400">
                            pcs
                          </span>
                        </div>
                        <span className="text-[11px] text-neutral-400 whitespace-nowrap">
                          {row.rangeLabel}
                        </span>
                      </div>
                    </td>

                    <td className="px-3 py-2.5">
                      {discountMode === "percent" ? (
                        <div className="relative inline-block rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-indigo-600 transition-colors">
                          <input
                            type="number"
                            min={0}
                            max={100}
                            step="0.5"
                            value={row.discountPercent === 0 ? "" : row.discountPercent}
                            placeholder="0"
                            onChange={(e) =>
                              onUpdateTier(
                                row.originalIndex,
                                "discountPercent",
                                e.target.value === ""
                                  ? 0
                                  : Math.max(0, parseFloat(e.target.value) || 0)
                              )
                            }
                            aria-label={`Tier ${row.tierNumber} discount percentage`}
                            className="h-8 w-20 !bg-transparent !border-0 !ring-0 pl-2.5 pr-6 text-xs font-bold text-indigo-600 tabular-nums focus:!outline-none dark:text-indigo-400"
                          />
                          <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[11px] font-bold text-neutral-400">
                            %
                          </span>
                        </div>
                      ) : (
                        <div className="relative inline-block rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-indigo-600 transition-colors">
                          <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-[11px] text-neutral-400">
                            ৳
                          </span>
                          <input
                            type="number"
                            min={0}
                            max={retailPrice}
                            value={row.unitPrice}
                            onChange={(e) => {
                              const targetUnit = Math.max(
                                0,
                                parseFloat(e.target.value) || 0
                              );
                              const pct =
                                retailPrice > 0
                                  ? Math.round(
                                      ((retailPrice - targetUnit) / retailPrice) * 1000
                                    ) / 10
                                  : 0;
                              onUpdateTier(
                                row.originalIndex,
                                "discountPercent",
                                Math.max(0, pct)
                              );
                            }}
                            aria-label={`Tier ${row.tierNumber} fixed unit price`}
                            className="h-8 w-24 !bg-transparent !border-0 !ring-0 pl-5 pr-2 text-xs font-bold text-indigo-600 tabular-nums focus:!outline-none dark:text-indigo-400"
                          />
                        </div>
                      )}
                    </td>

                    <td className="px-3 py-2.5 font-semibold tabular-nums text-neutral-900 dark:text-zinc-100">
                      ৳{row.unitPrice.toLocaleString()}
                    </td>

                    <td className="px-3 py-2.5 tabular-nums text-neutral-700 dark:text-zinc-300">
                      ৳{row.totalAtStart.toLocaleString()}
                    </td>

                    <td className="px-3 py-2.5 text-right tabular-nums">
                      <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                        ৳{Math.round(row.savingsAtStart).toLocaleString()}
                      </span>
                      <span className="ml-1.5 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
                        ৳{(Math.round(row.savingsPerUnit * 100) / 100).toLocaleString()}/pc
                      </span>
                    </td>

                    <td className="px-2 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => onRemoveTier(row.originalIndex)}
                        aria-label={`Remove Tier ${row.tierNumber}`}
                        className="rounded-lg p-1.5 text-neutral-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>

                  {row.issues.length > 0 && (
                    <tr className="bg-amber-50/40 dark:bg-amber-950/15">
                      <td colSpan={7} className="px-3 py-1.5">
                        <div className="flex flex-wrap items-center gap-3 text-[11px]">
                          {row.issues.map((issue) => (
                            <span
                              key={issue}
                              className={`inline-flex items-center gap-1 font-medium ${
                                row.hasError
                                  ? "text-red-600 dark:text-red-400"
                                  : "text-amber-700 dark:text-amber-400"
                              }`}
                            >
                              <AlertTriangle className="h-3 w-3 shrink-0" />
                              {issue}
                            </span>
                          ))}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
