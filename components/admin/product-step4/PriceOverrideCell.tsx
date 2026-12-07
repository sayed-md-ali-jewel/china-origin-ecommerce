"use client";

import React, { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

interface PriceOverrideCellProps {
  priceOverride: number | null | undefined;
  basePrice: number;
  onChange: (nextPrice: number | null) => void;
}

export function PriceOverrideCell({
  priceOverride,
  basePrice,
  onChange,
}: PriceOverrideCellProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(
    priceOverride !== null && priceOverride !== undefined ? String(priceOverride) : ""
  );
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraft(
      priceOverride !== null && priceOverride !== undefined ? String(priceOverride) : ""
    );
  }, [priceOverride]);

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);

  const commit = () => {
    const trimmed = draft.trim();
    if (trimmed === "") {
      onChange(null);
    } else {
      const parsed = parseFloat(trimmed);
      if (!Number.isNaN(parsed) && parsed >= 0) {
        onChange(parsed);
      }
    }
    setEditing(false);
  };

  const hasOverride = priceOverride !== null && priceOverride !== undefined;
  const diff = hasOverride ? (priceOverride as number) - basePrice : 0;

  if (editing) {
    return (
      <div className="inline-flex items-center gap-1">
        <div className="relative">
          <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-xs text-neutral-400">
            ৳
          </span>
          <input
            ref={inputRef}
            type="number"
            min={0}
            value={draft}
            placeholder={String(basePrice)}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                commit();
              } else if (e.key === "Escape") {
                setDraft(
                  priceOverride !== null && priceOverride !== undefined
                    ? String(priceOverride)
                    : ""
                );
                setEditing(false);
              }
            }}
            aria-label="Price override in BDT"
            className="h-8 w-24 rounded-lg border border-indigo-500 bg-white pl-5 pr-2 text-xs font-semibold tabular-nums text-neutral-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:bg-zinc-900 dark:text-zinc-100"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => setEditing(true)}
        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs transition-all tabular-nums ${
          hasOverride
            ? "border-indigo-200 bg-indigo-50/80 font-semibold text-indigo-800 hover:bg-indigo-100/70 dark:border-indigo-800/60 dark:bg-indigo-950/40 dark:text-indigo-200"
            : "border-transparent bg-neutral-100/70 font-normal text-neutral-500 hover:border-neutral-200 hover:bg-neutral-100 dark:bg-zinc-800/60 dark:text-zinc-400"
        }`}
      >
        {hasOverride ? (
          <>
            <span>৳{Number(priceOverride).toLocaleString()}</span>
            {diff !== 0 && (
              <span
                className={`text-[10px] font-medium ${
                  diff < 0
                    ? "text-emerald-700 dark:text-emerald-400"
                    : "text-amber-700 dark:text-amber-400"
                }`}
              >
                ({diff < 0 ? `৳${Math.abs(diff)} less` : `+৳${diff}`})
              </span>
            )}
          </>
        ) : (
          <span>Base ৳{Number(basePrice || 0).toLocaleString()}</span>
        )}
      </button>

      {hasOverride && (
        <button
          type="button"
          onClick={() => onChange(null)}
          title="Clear price override"
          aria-label="Clear price override"
          className="rounded p-0.5 text-neutral-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
