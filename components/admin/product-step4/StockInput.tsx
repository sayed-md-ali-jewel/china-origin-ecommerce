"use client";

import React, { useEffect, useState } from "react";
import { Minus, Plus } from "lucide-react";

interface StockInputProps {
  value: number;
  lowStockThreshold?: number;
  onChange: (nextValue: number) => void;
  showStatusPill?: boolean;
  compact?: boolean;
  inputId?: string;
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  ariaLabel?: string;
}

export function getStockStatus(stock: number, threshold = 10) {
  if (stock <= 0) return "out" as const;
  if (stock < threshold) return "low" as const;
  return "in" as const;
}

export function StockInput({
  value,
  lowStockThreshold = 10,
  onChange,
  showStatusPill = false,
  compact = false,
  inputId,
  onKeyDown,
  ariaLabel = "Stock quantity",
}: StockInputProps) {
  const status = getStockStatus(value, lowStockThreshold);
  const [draft, setDraft] = useState<string>(String(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setDraft(String(value));
    }
  }, [value, focused]);

  const handleDraftChange = (raw: string) => {
    setDraft(raw);
    if (raw === "") return;
    const parsed = parseInt(raw, 10);
    if (!Number.isNaN(parsed)) {
      onChange(Math.max(0, parsed));
    }
  };

  const handleDraftBlur = () => {
    setFocused(false);
    const parsed = parseInt(draft, 10);
    const finalVal = Number.isNaN(parsed) ? 0 : Math.max(0, parsed);
    setDraft(String(finalVal));
    onChange(finalVal);
  };

  const stateClasses =
    status === "out"
      ? "!border-rose-200 !bg-rose-50/90 !text-rose-900 dark:!border-rose-800/60 dark:!bg-rose-950/40 dark:!text-rose-200"
      : status === "low"
      ? "!border-amber-200 !bg-amber-50/90 !text-amber-900 dark:!border-amber-800/60 dark:!bg-amber-950/40 dark:!text-amber-200"
      : "!border-emerald-200 !bg-emerald-50/85 !text-emerald-900 dark:!border-emerald-800/60 dark:!bg-emerald-950/40 dark:!text-emerald-200";

  const stepStock = (e: React.MouseEvent, delta: number) => {
    e.preventDefault();
    const multiplier = e.shiftKey ? 10 : delta;
    const next = Math.max(0, value + (delta > 0 ? multiplier : -Math.abs(multiplier)));
    onChange(next);
  };

  if (compact) {
    return (
      <input
        id={inputId}
        type="number"
        min={0}
        value={draft}
        placeholder="0"
        aria-label={ariaLabel}
        onFocus={() => setFocused(true)}
        onBlur={handleDraftBlur}
        onChange={(e) => handleDraftChange(e.target.value)}
        onKeyDown={onKeyDown}
        className={`w-[56px] h-[30px] rounded-[8px] border text-center text-xs font-semibold tabular-nums transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${stateClasses}`}
      />
    );
  }

  return (
    <div className="inline-flex items-center gap-2">
      <div
        className={`group/stock relative inline-flex items-center rounded-lg border transition-all focus-within:ring-2 focus-within:ring-indigo-500/30 focus-within:border-indigo-500 ${stateClasses} ${
          compact ? "h-9 px-1" : "h-10 px-1.5"
        }`}
      >
        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => stepStock(e, -1)}
          title="Decrease by 1 (Shift+click for -10)"
          aria-label="Decrease stock"
          className="flex h-6 w-6 items-center justify-center rounded-md text-neutral-500 opacity-0 transition-opacity hover:bg-black/5 hover:text-neutral-900 group-hover/stock:opacity-100 group-focus-within/stock:opacity-100 dark:text-neutral-400 dark:hover:bg-white/10 dark:hover:text-white"
        >
          <Minus className="h-3 w-3" />
        </button>

        <input
          id={inputId}
          type="number"
          min={0}
          value={draft}
          placeholder="0"
          aria-label={ariaLabel}
          onFocus={() => setFocused(true)}
          onBlur={handleDraftBlur}
          onChange={(e) => handleDraftChange(e.target.value)}
          onKeyDown={onKeyDown}
          className={`bg-transparent text-center font-semibold tabular-nums focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${
            compact ? "w-11 text-xs" : "w-14 text-sm"
          }`}
        />

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => stepStock(e, 1)}
          title="Increase by 1 (Shift+click for +10)"
          aria-label="Increase stock"
          className="flex h-6 w-6 items-center justify-center rounded-md text-neutral-500 opacity-0 transition-opacity hover:bg-black/5 hover:text-neutral-900 group-hover/stock:opacity-100 group-focus-within/stock:opacity-100 dark:text-neutral-400 dark:hover:bg-white/10 dark:hover:text-white"
        >
          <Plus className="h-3 w-3" />
        </button>
      </div>

      {showStatusPill && (
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${
            status === "out"
              ? "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300"
              : status === "low"
              ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
              : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              status === "out"
                ? "bg-red-500"
                : status === "low"
                ? "bg-amber-500"
                : "bg-emerald-500"
            }`}
          />
          {status === "out" ? "Out" : status === "low" ? "Low" : "In stock"}
        </span>
      )}
    </div>
  );
}
