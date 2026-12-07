"use client";

import React from "react";

interface ToggleRowProps {
  enabled: boolean;
  onToggle: (next: boolean) => void;
  title: string;
  description: string;
}

export function ToggleRow({ enabled, onToggle, title, description }: ToggleRowProps) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-neutral-200/90 bg-neutral-50/70 px-4 py-3.5 dark:border-zinc-800 dark:bg-zinc-900/60">
      <div>
        <p className="text-sm font-semibold text-neutral-900 dark:text-zinc-100">
          {title}
        </p>
        <p className="text-xs text-neutral-500 dark:text-zinc-400">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        onClick={() => onToggle(!enabled)}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/40 ${
          enabled ? "bg-indigo-600" : "bg-neutral-300 dark:bg-zinc-700"
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
            enabled ? "translate-x-6" : "translate-x-1"
          }`}
        />
      </button>
    </div>
  );
}
