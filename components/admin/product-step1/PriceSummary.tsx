"use client";

import React from "react";
import { AlertTriangle, TrendingUp } from "lucide-react";

interface PriceSummaryProps {
  basePrice: number;
  salePrice: number | null;
  purchasePrice: number;
}

export function PriceSummary({
  basePrice,
  salePrice,
  purchasePrice,
}: PriceSummaryProps) {
  const sellingPrice = salePrice !== null && salePrice > 0 ? salePrice : basePrice;
  const discountPct =
    salePrice !== null && salePrice > 0 && basePrice > 0 && salePrice < basePrice
      ? Math.round(((basePrice - salePrice) / basePrice) * 100)
      : 0;
  const profit = sellingPrice - purchasePrice;
  const marginPct =
    sellingPrice > 0 && purchasePrice > 0
      ? Math.round((profit / sellingPrice) * 100)
      : null;

  const isBelowCost = purchasePrice > 0 && sellingPrice > 0 && sellingPrice < purchasePrice;

  return (
    <div className="space-y-2.5 pt-1">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800/50 border border-slate-200/80 dark:border-zinc-700/80 text-xs">
        <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900 dark:text-zinc-100">
          <TrendingUp className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
          Selling price: ৳{sellingPrice.toLocaleString()}
        </span>
        <span className="text-slate-300 dark:text-zinc-600">&bull;</span>
        <span className="text-slate-600 dark:text-zinc-300">
          Discount:{" "}
          <strong className={discountPct > 0 ? "text-rose-600 dark:text-rose-400" : ""}>
            {discountPct}%
          </strong>
        </span>
        {purchasePrice > 0 && (
          <>
            <span className="text-slate-300 dark:text-zinc-600">&bull;</span>
            <span className="text-slate-600 dark:text-zinc-300">
              Margin:{" "}
              <strong
                className={
                  profit < 0
                    ? "text-amber-600 dark:text-amber-400"
                    : "text-emerald-600 dark:text-emerald-400"
                }
              >
                {marginPct !== null ? `${marginPct}%` : "—"}
              </strong>{" "}
              / Profit:{" "}
              <strong
                className={
                  profit < 0
                    ? "text-amber-600 dark:text-amber-400"
                    : "text-emerald-600 dark:text-emerald-400"
                }
              >
                {profit < 0 ? `-৳${Math.abs(profit).toLocaleString()}` : `৳${profit.toLocaleString()}`}
              </strong>
            </span>
          </>
        )}
      </div>

      {isBelowCost && (
        <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-xs font-medium text-amber-800 dark:text-amber-300">
          <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>Selling price is lower than cost price (৳{purchasePrice.toLocaleString()}).</span>
        </div>
      )}
    </div>
  );
}
