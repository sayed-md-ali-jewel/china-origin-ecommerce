"use client";

import React from "react";

interface DiscountInputProps {
  basePrice: number;
  salePrice: string | number;
  discountMode: "direct" | "percentage";
  discountPercentInput: string;
  onModeChange: (mode: "direct" | "percentage") => void;
  onDirectPriceChange: (val: string) => void;
  onPercentChange: (val: string) => void;
}

export function DiscountInput({
  basePrice,
  salePrice,
  discountMode,
  discountPercentInput,
  onModeChange,
  onDirectPriceChange,
  onPercentChange,
}: DiscountInputProps) {
  const numSale = salePrice === "" ? NaN : Number(salePrice);
  const isInvalidHigh = !Number.isNaN(numSale) && basePrice > 0 && numSale > basePrice;
  const computedPct =
    !Number.isNaN(numSale) && basePrice > 0 && numSale < basePrice
      ? Math.round(((basePrice - numSale) / basePrice) * 100)
      : 0;

  return (
    <div className="space-y-1.5">
      <div className="group relative flex items-stretch h-11 rounded-[5px] border border-slate-300/90 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 dark:focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-600/20 transition-colors">
        <span className="pointer-events-none absolute -top-2 left-3 px-1 bg-white dark:bg-zinc-900 text-[11px] font-medium text-slate-500 dark:text-zinc-400 group-focus-within:text-blue-600 dark:group-focus-within:text-blue-400 leading-none z-10">
          Sale Discount <span className="text-slate-400 font-normal">(Optional)</span>
        </span>

        {/* Attached Segmented Control */}
        <div className="inline-flex items-center p-1 bg-slate-100/80 dark:bg-zinc-800 border-r border-slate-200 dark:border-zinc-700 rounded-l-[4px] shrink-0">
          <button
            type="button"
            onClick={() => onModeChange("direct")}
            className={`h-full px-2.5 rounded text-[11px] font-semibold transition-colors ${
              discountMode === "direct"
                ? "bg-white dark:bg-zinc-900 text-indigo-600 dark:text-indigo-400 shadow-xs"
                : "text-slate-500 hover:text-slate-800 dark:text-zinc-400"
            }`}
          >
            BDT
          </button>
          <button
            type="button"
            onClick={() => onModeChange("percentage")}
            className={`h-full px-2.5 rounded text-[11px] font-semibold transition-colors ${
              discountMode === "percentage"
                ? "bg-white dark:bg-zinc-900 text-indigo-600 dark:text-indigo-400 shadow-xs"
                : "text-slate-500 hover:text-slate-800 dark:text-zinc-400"
            }`}
          >
            %
          </button>
        </div>

        {/* Input */}
        <div className="relative flex-1 flex items-center">
          {discountMode === "direct" ? (
            <>
              <input
                type="number"
                inputMode="decimal"
                min={0}
                step="any"
                value={salePrice}
                onChange={(e) => onDirectPriceChange(e.target.value)}
                placeholder="Sale price (৳)"
                className="!border-0 !bg-transparent !ring-0 !shadow-none w-full h-full px-3 pr-16 text-sm font-medium focus:outline-none"
              />
              {computedPct > 0 && (
                <span className="absolute right-2.5 px-2 py-0.5 rounded text-[11px] font-semibold bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                  -{computedPct}%
                </span>
              )}
            </>
          ) : (
            <>
              <input
                type="number"
                inputMode="decimal"
                min={0}
                max={99}
                step="any"
                value={discountPercentInput}
                onChange={(e) => onPercentChange(e.target.value)}
                placeholder="% off (e.g. 15)"
                className="!border-0 !bg-transparent !ring-0 !shadow-none w-full h-full px-3 pr-20 text-sm font-medium focus:outline-none"
              />
              {salePrice !== "" && Number(salePrice) > 0 && (
                <span className="absolute right-2.5 px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                  ৳{Number(salePrice).toLocaleString()}
                </span>
              )}
            </>
          )}
        </div>
      </div>

      {isInvalidHigh && (
        <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
          Sale price cannot be greater than MSRP (৳{basePrice.toLocaleString()}).
        </p>
      )}
    </div>
  );
}
