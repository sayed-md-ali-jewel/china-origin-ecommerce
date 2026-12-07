"use client";

import React from "react";
import { EyeOff } from "lucide-react";

interface AdminOnlyStripProps {
  sellingPrice: number;
  costPrice: number;
  skuCount: number;
  totalStock: number;
}

export function AdminOnlyStrip({
  sellingPrice,
  costPrice,
  skuCount,
  totalStock,
}: AdminOnlyStripProps) {
  const profit = costPrice > 0 ? sellingPrice - costPrice : null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-200/80 bg-neutral-100/80 px-3.5 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex items-center gap-1.5 text-neutral-500 dark:text-zinc-400">
        <EyeOff className="h-3.5 w-3.5" />
        <span className="font-semibold uppercase tracking-wider text-[10px]">
          Admin Only
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2 tabular-nums">
        {profit !== null && (
          <span
            className={`rounded-md px-2 py-0.5 font-semibold ${
              profit >= 0
                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                : "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300"
            }`}
          >
            Est. Profit: ৳{profit.toLocaleString()}/pc
          </span>
        )}
        <span className="rounded-md bg-white px-2 py-0.5 font-medium text-neutral-700 border border-neutral-200 dark:bg-zinc-800 dark:border-zinc-700 dark:text-zinc-200">
          {skuCount} SKUs · {totalStock.toLocaleString()} Total Stock
        </span>
      </div>
    </div>
  );
}
