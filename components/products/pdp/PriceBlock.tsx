"use client";

import React from "react";
import { formatBDT } from "./formatBDT";

interface PriceBlockProps {
  activePrice: number;
  basePrice: number;
}

export function PriceBlock({ activePrice, basePrice }: PriceBlockProps) {
  const hasDiscount = basePrice > activePrice && activePrice > 0;
  const savings = hasDiscount ? basePrice - activePrice : 0;
  const discountPct = hasDiscount ? Math.round((savings / basePrice) * 100) : 0;

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-baseline gap-3 tabular-nums">
        <span className="text-3xl font-bold tracking-tight text-zinc-950 dark:text-white transition-all duration-200">
          {formatBDT(activePrice)}
        </span>

        {hasDiscount && (
          <>
            <span className="text-base text-zinc-400 line-through">
              {formatBDT(basePrice)}
            </span>
            <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
              Save {formatBDT(savings)} ({discountPct}%)
            </span>
          </>
        )}
      </div>
      <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
        Inclusive of VAT · Free delivery on orders over {formatBDT(2500)}
      </p>
    </div>
  );
}
