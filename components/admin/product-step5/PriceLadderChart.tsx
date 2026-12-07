"use client";

import React from "react";
import { IBulkTierDiscount } from "@/types";
import { computeTierRows } from "./b2bMath";

interface PriceLadderChartProps {
  tiers: IBulkTierDiscount[];
  retailPrice: number;
  costPrice: number;
  moq: number;
}

export function PriceLadderChart({
  tiers,
  retailPrice,
  costPrice,
  moq,
}: PriceLadderChartProps) {
  const rows = computeTierRows(tiers, retailPrice, costPrice, moq);
  const steps = [
    { label: "Retail", unitPrice: retailPrice, isBelowCost: costPrice > 0 && retailPrice < costPrice },
    ...rows.map((r) => ({
      label: `Tier ${r.tierNumber} (${r.minQty}+)`,
      unitPrice: r.unitPrice,
      isBelowCost: costPrice > 0 && r.unitPrice < costPrice,
    })),
  ];

  const maxPrice = Math.max(retailPrice, costPrice, 1);
  const costLinePercent = costPrice > 0 ? Math.min(100, (costPrice / maxPrice) * 100) : null;

  return (
    <div className="rounded-[10px] border border-[#E8EAEF] bg-white p-4 space-y-3 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-slate-800 dark:text-zinc-200">
          Visual Price Ladder
        </span>
        {costPrice > 0 && (
          <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-zinc-400">
            <span className="w-3 border-t-2 border-dashed border-emerald-600/80 inline-block" />
            Cost floor:{" "}
            <strong className="text-slate-800 dark:text-zinc-200 tabular-nums">
              ৳{costPrice.toLocaleString()}
            </strong>
          </span>
        )}
      </div>

      <div className="relative pt-2">
        <div className="flex items-end justify-around gap-4 h-28 px-2">
          {steps.map((s) => {
            const heightPct = Math.max(16, Math.round((s.unitPrice / maxPrice) * 100));
            return (
              <div
                key={s.label}
                className="flex-1 max-w-[96px] flex flex-col items-center justify-end h-full gap-1.5"
              >
                <span className="text-xs font-semibold tabular-nums text-slate-800 dark:text-zinc-100">
                  ৳{s.unitPrice.toLocaleString()}
                </span>
                <div className="w-full flex-1 flex items-end justify-center">
                  <div
                    className={`w-12 rounded-t-[6px] border border-b-0 transition-all duration-300 ${
                      s.isBelowCost
                        ? "bg-rose-100 border-rose-300 dark:bg-rose-950/60 dark:border-rose-800"
                        : s.label === "Retail"
                        ? "bg-slate-100 border-slate-200 dark:bg-zinc-800 dark:border-zinc-700"
                        : "bg-indigo-500/85 border-indigo-600/40"
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
                <span className="text-[11px] font-medium text-slate-500 dark:text-zinc-400 truncate max-w-full">
                  {s.label}
                </span>
              </div>
            );
          })}
        </div>

        {costLinePercent !== null && (
          <div
            className="pointer-events-none absolute inset-x-0 border-t border-dashed border-emerald-600/70"
            style={{ bottom: `calc(${costLinePercent * 0.65}% + 22px)` }}
          />
        )}
      </div>
    </div>
  );
}
