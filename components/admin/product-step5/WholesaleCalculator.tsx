"use client";

import React, { useState } from "react";
import { Calculator } from "lucide-react";
import { IBulkTierDiscount } from "@/types";
import { calculateWholesaleQuote } from "./b2bMath";

interface WholesaleCalculatorProps {
  tiers: IBulkTierDiscount[];
  retailPrice: number;
  costPrice: number;
  defaultQty?: number;
}

export function WholesaleCalculator({
  tiers,
  retailPrice,
  costPrice,
  defaultQty = 75,
}: WholesaleCalculatorProps) {
  const [qty, setQty] = useState<number>(defaultQty);
  const quote = calculateWholesaleQuote(qty, tiers, retailPrice, costPrice);

  return (
    <div className="rounded-xl border border-indigo-200/70 bg-indigo-50/40 p-3.5 dark:border-indigo-900/50 dark:bg-indigo-950/20">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <Calculator className="h-4 w-4" />
          </div>
          <div>
            <p className="text-xs font-semibold text-neutral-900 dark:text-zinc-100">
              Try It: Wholesale Quote Calculator
            </p>
            <p className="text-[11px] text-neutral-500 dark:text-zinc-400">
              Test any order quantity to preview buyer total &amp; profit.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs font-medium text-neutral-600 dark:text-zinc-300">
            Qty:
          </label>
          <input
            type="number"
            min={1}
            value={qty}
            onChange={(e) => setQty(Math.max(0, parseInt(e.target.value, 10) || 0))}
            className="h-9 w-24 rounded-lg border border-neutral-200 bg-white px-2.5 text-xs font-semibold tabular-nums focus:border-indigo-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
          />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg bg-white/90 px-3 py-2 text-xs border border-indigo-100 dark:bg-zinc-900/80 dark:border-zinc-800">
        <span className="font-semibold text-indigo-700 dark:text-indigo-400">
          {quote.tierNumber
            ? `Tier ${quote.tierNumber} applies (${quote.discountPercent}% OFF)`
            : "Standard Retail Rate"}
        </span>
        <span className="text-neutral-300 dark:text-zinc-700">·</span>
        <span className="tabular-nums text-neutral-800 dark:text-zinc-200">
          <strong>৳{quote.unitPrice.toLocaleString()}</strong>/pc
        </span>
        <span className="text-neutral-300 dark:text-zinc-700">·</span>
        <span className="tabular-nums text-neutral-800 dark:text-zinc-200">
          Total <strong>৳{quote.total.toLocaleString()}</strong>
        </span>
        {quote.profit !== null && (
          <>
            <span className="text-neutral-300 dark:text-zinc-700">·</span>
            <span
              className={`font-semibold tabular-nums ${
                quote.profit >= 0
                  ? "text-emerald-700 dark:text-emerald-400"
                  : "text-red-600 dark:text-red-400"
              }`}
            >
              {quote.profit >= 0
                ? `You earn ৳${quote.profit.toLocaleString()} profit`
                : `Loss of ৳${Math.abs(quote.profit).toLocaleString()}`}
            </span>
          </>
        )}
      </div>
    </div>
  );
}
