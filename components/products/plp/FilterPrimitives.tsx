"use client";

import React, { useState } from "react";
import { ChevronDown, X } from "lucide-react";

interface FilterSectionProps {
  title: string;
  defaultOpen?: boolean;
  activeCount?: number;
  children: React.ReactNode;
}

export function FilterSection({
  title,
  defaultOpen = false,
  activeCount = 0,
  children,
}: FilterSectionProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border-b border-zinc-100/90 dark:border-zinc-800/80 py-4 last:border-b-0">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        aria-expanded={open}
        className="flex w-full items-center justify-between text-left group"
      >
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-zinc-700 dark:text-zinc-200 group-hover:text-zinc-950 dark:group-hover:text-white transition-colors">
            {title}
          </span>
          {activeCount > 0 && (
            <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-500/15 px-1.5 text-[10px] font-bold text-amber-700 dark:bg-amber-500/20 dark:text-amber-400">
              {activeCount}
            </span>
          )}
        </div>
        <ChevronDown
          className={`h-3.5 w-3.5 text-zinc-400 transition-transform duration-200 ${
            open ? "rotate-180 text-zinc-700 dark:text-zinc-200" : ""
          }`}
        />
      </button>

      {open && <div className="pt-3.5">{children}</div>}
    </div>
  );
}

export interface AppliedChip {
  key: string;
  label: string;
  onRemove: () => void;
}

export function AppliedFilterChips({
  chips,
  onClearAll,
}: {
  chips: AppliedChip[];
  onClearAll: () => void;
}) {
  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          onClick={chip.onRemove}
          className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-medium text-zinc-800 shadow-2xs transition-all hover:border-zinc-900 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-zinc-500"
        >
          <span>{chip.label}</span>
          <X className="h-3 w-3 text-zinc-400" />
        </button>
      ))}
      <button
        type="button"
        onClick={onClearAll}
        className="text-xs font-semibold text-amber-700 hover:underline dark:text-amber-400 px-1.5"
      >
        Clear all
      </button>
    </div>
  );
}

interface PriceRangeSliderProps {
  minBound?: number;
  maxBound?: number;
  minVal: number;
  maxVal: number;
  histogram?: number[];
  onChange: (min: number, max: number) => void;
}

export function PriceRangeSlider({
  minBound = 0,
  maxBound = 10000,
  minVal,
  maxVal,
  histogram = [15, 35, 65, 90, 75, 55, 40, 25, 18, 10],
  onChange,
}: PriceRangeSliderProps) {
  const safeMin = Math.max(minBound, Math.min(minVal, maxVal));
  const safeMax = Math.min(maxBound, Math.max(maxVal, safeMin));
  const leftPct = ((safeMin - minBound) / (maxBound - minBound)) * 100;
  const rightPct = ((safeMax - minBound) / (maxBound - minBound)) * 100;

  return (
    <div className="space-y-2.5">
      {/* Mini distribution histogram */}
      <div className="flex items-end gap-1.5 h-8 px-1">
        {histogram.map((h, idx) => {
          const barPct = (idx / histogram.length) * 100;
          const inRange = barPct >= leftPct && barPct <= rightPct;
          return (
            <div
              key={idx}
              className={`flex-1 rounded-t-sm transition-colors duration-200 ${
                inRange
                  ? "bg-zinc-900/80 dark:bg-amber-500"
                  : "bg-zinc-200/80 dark:bg-zinc-800"
              }`}
              style={{ height: `${Math.max(14, h)}%` }}
            />
          );
        })}
      </div>

      {/* Dual range track */}
      <div className="relative h-5 flex items-center">
        <div className="h-1 w-full rounded-full bg-zinc-200 dark:bg-zinc-800">
          <div
            className="absolute h-1 rounded-full bg-zinc-900 dark:bg-amber-500"
            style={{
              left: `${leftPct}%`,
              width: `${Math.max(0, rightPct - leftPct)}%`,
            }}
          />
        </div>
        <input
          type="range"
          min={minBound}
          max={maxBound}
          step={100}
          value={safeMin}
          aria-label="Minimum price"
          onChange={(e) => {
            const next = Math.min(Number(e.target.value), safeMax);
            onChange(next, safeMax);
          }}
          className="pointer-events-none absolute inset-0 w-full appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-zinc-900 [&::-webkit-slider-thumb]:shadow-sm [&::-webkit-slider-thumb]:transition-transform [&::-webkit-slider-thumb]:hover:scale-110 dark:[&::-webkit-slider-thumb]:border-amber-500 dark:[&::-webkit-slider-thumb]:bg-zinc-950"
        />
        <input
          type="range"
          min={minBound}
          max={maxBound}
          step={100}
          value={safeMax}
          aria-label="Maximum price"
          onChange={(e) => {
            const next = Math.max(Number(e.target.value), safeMin);
            onChange(safeMin, next);
          }}
          className="pointer-events-none absolute inset-0 w-full appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-zinc-900 [&::-webkit-slider-thumb]:shadow-sm [&::-webkit-slider-thumb]:transition-transform [&::-webkit-slider-thumb]:hover:scale-110 dark:[&::-webkit-slider-thumb]:border-amber-500 dark:[&::-webkit-slider-thumb]:bg-zinc-950"
        />
      </div>
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="rounded-2xl border border-zinc-200/80 bg-white overflow-hidden animate-pulse dark:border-zinc-800 dark:bg-zinc-900">
      <div className="aspect-[4/5] bg-zinc-200/80 dark:bg-zinc-800" />
      <div className="p-3.5 space-y-2.5">
        <div className="flex justify-between">
          <div className="h-3 w-16 rounded bg-zinc-200 dark:bg-zinc-800" />
          <div className="h-3 w-10 rounded bg-zinc-200 dark:bg-zinc-800" />
        </div>
        <div className="h-4 w-full rounded bg-zinc-200 dark:bg-zinc-800" />
        <div className="h-4 w-2/3 rounded bg-zinc-200 dark:bg-zinc-800" />
        <div className="flex gap-1.5 pt-1">
          <div className="h-4 w-4 rounded-full bg-zinc-200 dark:bg-zinc-800" />
          <div className="h-4 w-4 rounded-full bg-zinc-200 dark:bg-zinc-800" />
          <div className="h-4 w-4 rounded-full bg-zinc-200 dark:bg-zinc-800" />
        </div>
        <div className="h-5 w-24 rounded bg-zinc-200 dark:bg-zinc-800 pt-1" />
      </div>
    </div>
  );
}
