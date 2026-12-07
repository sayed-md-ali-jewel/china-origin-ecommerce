"use client";

import React, { useState } from "react";
import { RefreshCw, Check, RotateCcw, AlertTriangle } from "lucide-react";

interface BulkToolbarProps {
  selectedCount: number;
  scopedCount: number;
  scopeLabel: string;
  allFilteredSelected: boolean;
  basePrice?: number;
  onToggleSelectAll: () => void;
  onClearSelection: () => void;
  onSetStock: (stock: number) => void;
  onAddStock: (delta: number) => void;
  onApplyPrice: (price: number | null) => void;
  onRegenerateSkus: () => void;
}

export function BulkToolbar({
  selectedCount,
  scopedCount,
  scopeLabel,
  allFilteredSelected,
  basePrice = 0,
  onToggleSelectAll,
  onClearSelection,
  onSetStock,
  onAddStock,
  onApplyPrice,
  onRegenerateSkus,
}: BulkToolbarProps) {
  const [customStock, setCustomStock] = useState("");
  const [addStockVal, setAddStockVal] = useState("");
  const [bulkPrice, setBulkPrice] = useState("");
  const [pendingLowPrice, setPendingLowPrice] = useState<number | null>(null);

  const activeScopeText =
    selectedCount > 0
      ? `${selectedCount} selected`
      : `${scopeLabel} (${scopedCount})`;

  return (
    <div className="relative rounded-[10px] border border-indigo-200/80 bg-indigo-50/60 px-3.5 py-3 dark:border-indigo-900/60 dark:bg-indigo-950/30 space-y-2.5">
      {/* Top Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleSelectAll}
            className="inline-flex h-8 items-center gap-2 rounded-[8px] border border-[#E8EAEF] bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <span
              className={`w-[18px] h-[18px] rounded-[5px] border inline-flex items-center justify-center transition-colors shrink-0 ${
                allFilteredSelected && scopedCount > 0
                  ? "border-indigo-600 bg-indigo-600 text-white"
                  : "border-slate-300 bg-white dark:border-zinc-600 dark:bg-zinc-900"
              }`}
            >
              {allFilteredSelected && scopedCount > 0 && (
                <Check className="w-3 h-3 stroke-[3]" />
              )}
            </span>
            <span>{allFilteredSelected && scopedCount > 0 ? "Deselect all" : "Select all"}</span>
          </button>

          <span className="inline-flex h-7 items-center gap-1.5 rounded-full bg-indigo-100/80 px-2.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300 tabular-nums">
            Applies to: {activeScopeText}
          </span>

          {selectedCount > 0 && (
            <button
              type="button"
              onClick={onClearSelection}
              className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-zinc-200 rounded-[8px] px-1.5 py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              Clear
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onRegenerateSkus}
          className="inline-flex h-7 items-center gap-1.5 rounded-[8px] border border-[#E8EAEF] bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ml-auto"
          title="Auto-generate SKU codes from Style ID, Color & Size"
        >
          <RefreshCw className="h-3.5 w-3.5 text-slate-500" />
          <span>Regenerate SKUs</span>
        </button>
      </div>

      {/* Controls Grid: 3 Groups (1.6fr / 1fr / 1.1fr) */}
      <div className="grid grid-cols-1 min-[900px]:grid-cols-[1.6fr_1fr_1.1fr] gap-2 min-[900px]:gap-3">
        {/* Group A: Set stock */}
        <div className="space-y-1">
          <p className="text-[11px] font-medium text-slate-600 dark:text-zinc-400">
            Set stock
          </p>
          <div className="flex items-center gap-1.5 h-7">
            {[0, 25, 50, 100].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => onSetStock(preset)}
                className="h-7 px-2 rounded-[8px] border border-[#E8EAEF] bg-white text-xs font-semibold tabular-nums text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 transition-colors dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                {preset}
              </button>
            ))}
            <input
              type="number"
              min={0}
              value={customStock}
              onChange={(e) => setCustomStock(e.target.value)}
              placeholder="Custom"
              className="h-7 min-w-0 flex-1 rounded-[8px] border border-[#E8EAEF] bg-white px-2 text-xs tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            />
            <button
              type="button"
              onClick={() => {
                const parsed = parseInt(customStock, 10);
                if (!Number.isNaN(parsed) && parsed >= 0) {
                  onSetStock(parsed);
                  setCustomStock("");
                }
              }}
              className="h-7 rounded-[8px] bg-indigo-600 px-2.5 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              Set
            </button>
          </div>
        </div>

        {/* Group B: Add or remove */}
        <div className="space-y-1">
          <p className="text-[11px] font-medium text-slate-600 dark:text-zinc-400">
            Add or remove
          </p>
          <div className="flex items-center gap-1.5 h-7">
            <input
              type="number"
              value={addStockVal}
              onChange={(e) => setAddStockVal(e.target.value)}
              placeholder="+10"
              className="h-7 min-w-0 flex-1 rounded-[8px] border border-[#E8EAEF] bg-white px-2 text-xs tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            />
            <button
              type="button"
              onClick={() => {
                const parsed = parseInt(addStockVal, 10);
                if (!Number.isNaN(parsed) && parsed !== 0) {
                  onAddStock(parsed);
                  setAddStockVal("");
                }
              }}
              className="h-7 rounded-[8px] border border-[#E8EAEF] bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              Add
            </button>
          </div>
        </div>

        {/* Group C: Price override (BDT ৳) */}
        <div className="space-y-1">
          <p className="text-[11px] font-medium text-slate-600 dark:text-zinc-400">
            Price override (BDT ৳)
          </p>
          <div className="flex items-center gap-1.5 h-7">
            <input
              type="number"
              min={0}
              value={bulkPrice}
              onChange={(e) => setBulkPrice(e.target.value)}
              placeholder="Override"
              className="h-7 min-w-0 flex-1 rounded-[8px] border border-[#E8EAEF] bg-white px-2 text-xs tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            />
            <button
              type="button"
              onClick={() => {
                const parsed = parseFloat(bulkPrice);
                if (!Number.isNaN(parsed) && parsed >= 0) {
                  if (basePrice > 0 && parsed < basePrice) {
                    setPendingLowPrice(parsed);
                  } else {
                    onApplyPrice(parsed);
                    setBulkPrice("");
                  }
                }
              }}
              className="h-7 rounded-[8px] bg-slate-900 px-2.5 text-xs font-medium text-white hover:bg-slate-800 dark:bg-zinc-100 dark:text-zinc-900 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              Apply
            </button>
            <button
              type="button"
              onClick={() => {
                setPendingLowPrice(null);
                onApplyPrice(null);
              }}
              title="Reset price override to base price"
              aria-label="Reset price override to base price"
              className="inline-flex h-7 w-7 items-center justify-center rounded-[8px] border border-[#E8EAEF] bg-white text-slate-500 hover:text-slate-800 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Warning Confirmation when Override Price < Set Price */}
      {pendingLowPrice !== null && (
        <div
          role="alertdialog"
          aria-labelledby="low-price-warning-title"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-amber-300 bg-amber-50/90 px-3 py-2 text-xs dark:border-amber-800 dark:bg-amber-950/40"
        >
          <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200">
            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span id="low-price-warning-title">
              Override price (<strong>৳{pendingLowPrice.toLocaleString()}</strong>) is lower than the set price (<strong>৳{basePrice.toLocaleString()}</strong>). Apply to {activeScopeText}?
            </span>
          </div>
          <div className="flex items-center gap-1.5 ml-auto">
            <button
              type="button"
              onClick={() => setPendingLowPrice(null)}
              className="h-7 rounded-[6px] border border-amber-300/80 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-amber-800 dark:bg-zinc-900 dark:text-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onApplyPrice(pendingLowPrice);
                setPendingLowPrice(null);
                setBulkPrice("");
              }}
              className="h-7 rounded-[6px] bg-amber-600 px-3 text-xs font-semibold text-white hover:bg-amber-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              Okay
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
