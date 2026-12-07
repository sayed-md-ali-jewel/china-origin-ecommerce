"use client";

import React, { useState } from "react";
import { Check, Plus } from "lucide-react";

interface SuggestionChipsProps {
  chips: string[];
  currentValue: string;
  onApply: (nextValue: string) => void;
  allowAppend?: boolean;
  label?: string;
}

export function SuggestionChips({
  chips,
  currentValue,
  onApply,
  allowAppend = true,
  label = "Suggestions:",
}: SuggestionChipsProps) {
  const [appendMode, setAppendMode] = useState(false);

  if (!chips || chips.length === 0) return null;

  const handleChipClick = (chip: string) => {
    if (appendMode && currentValue.trim()) {
      if (currentValue.toLowerCase().includes(chip.toLowerCase())) return;
      onApply(`${currentValue.trim()} • ${chip}`);
    } else {
      onApply(chip);
    }
  };

  return (
    <div className="space-y-1.5 mt-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-slate-400 dark:text-zinc-500">
          {label}
        </span>
        {allowAppend && (
          <button
            type="button"
            onClick={() => setAppendMode((v) => !v)}
            className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            Mode: {appendMode ? "Append" : "Replace"}
          </button>
        )}
      </div>

      <div className="relative">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pr-6 scrollbar-thin">
          {chips.map((chip) => {
            const isApplied =
              currentValue.trim().toLowerCase() === chip.toLowerCase() ||
              (appendMode && currentValue.toLowerCase().includes(chip.toLowerCase()));

            return (
              <button
                key={chip}
                type="button"
                onClick={() => handleChipClick(chip)}
                aria-pressed={isApplied}
                className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border transition-all duration-150 ${
                  isApplied
                    ? "bg-indigo-50 dark:bg-indigo-950/60 border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300"
                    : "bg-slate-50 dark:bg-zinc-800/70 border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300 hover:bg-indigo-50/60 hover:border-indigo-200 hover:text-indigo-700 dark:hover:bg-zinc-800"
                }`}
              >
                {isApplied ? (
                  <Check className="w-3 h-3 text-indigo-600 dark:text-indigo-400 shrink-0" />
                ) : (
                  <Plus className="w-3 h-3 opacity-60 shrink-0" />
                )}
                <span className="whitespace-nowrap">{chip}</span>
              </button>
            );
          })}
        </div>
        <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-white dark:from-zinc-900 to-transparent" />
      </div>
    </div>
  );
}
