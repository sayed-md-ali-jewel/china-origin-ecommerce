"use client";

import React from "react";
import { Check } from "lucide-react";

interface ToggleCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
  tooltipOnHover?: boolean;
}

export function ToggleCard({
  icon,
  title,
  description,
  checked,
  onToggle,
  tooltipOnHover = false,
}: ToggleCardProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onToggle}
      className={`group relative p-3.5 rounded-xl border text-left transition-all duration-150 flex ${
        tooltipOnHover ? "items-center" : "items-start"
      } justify-between gap-3 hover:-translate-y-0.5 ${
        checked
          ? "bg-indigo-50/70 dark:bg-indigo-950/40 border-indigo-600 ring-1 ring-indigo-600/20"
          : "bg-slate-50/60 dark:bg-zinc-800/40 border-slate-200 dark:border-zinc-700 hover:border-indigo-300"
      }`}
    >
      <div className={`flex ${tooltipOnHover ? "items-center" : "items-start"} gap-2.5 min-w-0`}>
        <div
          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
            checked
              ? "bg-indigo-600 text-white"
              : "bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-slate-500"
          }`}
        >
          {icon}
        </div>
        <div className="min-w-0">
          <div className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
            {title}
          </div>
          {!tooltipOnHover && (
            <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5 leading-snug">
              {description}
            </p>
          )}
        </div>
      </div>

      {tooltipOnHover && (
        <span
          role="tooltip"
          className="pointer-events-none opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-150 absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-zinc-800 text-white text-[11px] font-medium whitespace-nowrap shadow-md z-30 border border-slate-700/60"
        >
          {description}
        </span>
      )}

      <span
        className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
          tooltipOnHover ? "" : "mt-0.5"
        } transition-colors ${
          checked
            ? "bg-indigo-600 text-white"
            : "border border-slate-300 dark:border-zinc-600 bg-white dark:bg-zinc-900"
        }`}
      >
        {checked && <Check className="w-3 h-3" />}
      </span>
    </button>
  );
}
