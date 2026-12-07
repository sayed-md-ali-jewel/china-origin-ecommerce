"use client";

import React, { useState } from "react";
import { ChevronDown, ChevronUp, History } from "lucide-react";

interface ChangeSummaryProps {
  changes: string[];
}

export function ChangeSummary({ changes }: ChangeSummaryProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-2xl border border-neutral-200/90 bg-white shadow-xs overflow-hidden dark:border-zinc-800 dark:bg-zinc-900">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-neutral-50/70 dark:hover:bg-zinc-800/40"
      >
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-indigo-600" />
          <span className="text-xs font-semibold text-neutral-800 dark:text-zinc-100">
            What Changed in This Session ({changes.length})
          </span>
        </div>
        {open ? (
          <ChevronUp className="h-4 w-4 text-neutral-400" />
        ) : (
          <ChevronDown className="h-4 w-4 text-neutral-400" />
        )}
      </button>

      {open && (
        <div className="border-t border-neutral-100 px-4 py-3 dark:border-zinc-800">
          {changes.length === 0 ? (
            <p className="text-xs text-neutral-500 dark:text-zinc-400">
              No edits detected compared to the initial loaded style.
            </p>
          ) : (
            <ul className="space-y-1.5 text-xs text-neutral-700 dark:text-zinc-300">
              {changes.map((c, idx) => (
                <li key={idx} className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 shrink-0" />
                  <span>{c}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
