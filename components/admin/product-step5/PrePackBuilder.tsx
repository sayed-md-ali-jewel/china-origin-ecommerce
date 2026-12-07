"use client";

import React, { useState } from "react";
import { AlertTriangle, Minus, Plus, Package, Type } from "lucide-react";
import { IProductSize } from "@/types";
import { formatPrePackString, parsePrePackTotal } from "./b2bMath";

interface PrePackBuilderProps {
  value: string;
  moq: number;
  sizes: IProductSize[];
  onChange: (next: string) => void;
}

export function PrePackBuilder({ value, moq, sizes, onChange }: PrePackBuilderProps) {
  const [textMode, setTextMode] = useState(false);
  const [counts, setCounts] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    sizes.forEach((s) => {
      const regex = new RegExp(`(\\d+)${s.name}(?:-|\\s|$)`, "i");
      const m = value.match(regex);
      initial[s.name] = m ? parseInt(m[1], 10) : 0;
    });
    return initial;
  });

  const totalPack = textMode
    ? parsePrePackTotal(value)
    : Object.values(counts).reduce((sum, n) => sum + n, 0);

  const isMultipleMismatch = moq > 0 && totalPack > 0 && moq % totalPack !== 0;

  const updateCount = (sizeName: string, delta: number) => {
    const nextCounts = {
      ...counts,
      [sizeName]: Math.max(0, (counts[sizeName] || 0) + delta),
    };
    setCounts(nextCounts);
    onChange(formatPrePackString(nextCounts));
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="flex items-center gap-1.5 text-xs font-semibold text-neutral-700 dark:text-zinc-300">
          <Package className="h-3.5 w-3.5 text-neutral-400" />
          <span>Pre-Pack Size Breakdown (Optional)</span>
          {totalPack > 0 && (
            <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
              {totalPack} pcs / pack
            </span>
          )}
        </label>
        <button
          type="button"
          onClick={() => setTextMode((prev) => !prev)}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
        >
          <Type className="h-3 w-3" />
          {textMode ? "Use ratio builder" : "Edit as text"}
        </button>
      </div>

      {textMode || sizes.length === 0 ? (
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="e.g. 6 pcs: 1S-2M-2L-1XL pre-pack"
          className="h-10 w-full rounded-[8px] border border-[#E8EAEF] bg-white px-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
        />
      ) : (
        <div className="rounded-[8px] border border-[#E8EAEF] bg-white p-2.5 space-y-2 dark:border-zinc-700 dark:bg-zinc-900">
          <div className="flex flex-wrap gap-1.5">
            {sizes.map((s) => {
              const qty = counts[s.name] || 0;
              return (
                <div
                  key={s.name}
                  className={`inline-flex h-7 items-center gap-1 rounded-[5px] border px-2 text-xs transition-colors ${
                    qty > 0
                      ? "border-indigo-400 bg-indigo-50/70 text-indigo-900 dark:border-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-200"
                      : "border-[#E8EAEF] bg-slate-50/60 text-slate-600 dark:border-zinc-700 dark:bg-zinc-800/60 dark:text-zinc-300"
                  }`}
                >
                  <span className="font-semibold">{s.name}</span>
                  <button
                    type="button"
                    onClick={() => updateCount(s.name, -1)}
                    aria-label={`Decrease ${s.name} in pack`}
                    className="rounded-[4px] p-0.5 text-slate-500 hover:bg-black/5 dark:hover:bg-white/10"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="w-4 text-center font-bold tabular-nums">{qty}</span>
                  <button
                    type="button"
                    onClick={() => updateCount(s.name, 1)}
                    aria-label={`Increase ${s.name} in pack`}
                    className="rounded-[4px] p-0.5 text-slate-500 hover:bg-black/5 dark:hover:bg-white/10"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
              );
            })}
          </div>
          {value && (
            <p className="text-[11px] font-mono text-slate-500 dark:text-zinc-400">
              Generated: {value}
            </p>
          )}
        </div>
      )}

      {isMultipleMismatch && (
        <p className="flex items-center gap-1.5 text-[11px] font-medium text-amber-700 dark:text-amber-400">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          MOQ ({moq} pcs) is not a multiple of pack size ({totalPack} pcs).
        </p>
      )}
    </div>
  );
}
