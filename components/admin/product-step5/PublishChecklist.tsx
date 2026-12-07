"use client";

import React from "react";
import { CheckCircle2, AlertTriangle, ChevronRight } from "lucide-react";

export interface ChecklistItem {
  id: string;
  label: string;
  ok: boolean;
  step: number;
  detail?: string;
}

interface PublishChecklistProps {
  items: ChecklistItem[];
  onJumpToStep: (step: number) => void;
}

export function PublishChecklist({ items, onJumpToStep }: PublishChecklistProps) {
  const issueCount = items.filter((i) => !i.ok).length;

  return (
    <div className="rounded-2xl border border-neutral-200/90 bg-white shadow-xs overflow-hidden dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex items-center justify-between border-b border-neutral-100 bg-neutral-50/70 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-800/40">
        <span className="text-xs font-semibold text-neutral-800 dark:text-zinc-100">
          Pre-Publish Checklist
        </span>
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
            issueCount === 0
              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
              : "bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
          }`}
        >
          {issueCount === 0
            ? "Ready to publish"
            : `${issueCount} issue${issueCount === 1 ? "" : "s"} to review`}
        </span>
      </div>

      <div className="divide-y divide-neutral-100 dark:divide-zinc-800">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onJumpToStep(item.step)}
            className="flex w-full items-center justify-between gap-2 px-4 py-2.5 text-left text-xs transition-colors hover:bg-neutral-50 dark:hover:bg-zinc-800/50"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {item.ok ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />
              )}
              <div className="min-w-0">
                <p className="font-medium text-neutral-800 dark:text-zinc-200 truncate">
                  {item.label}
                </p>
                {item.detail && (
                  <p className="text-[11px] text-neutral-400 truncate">{item.detail}</p>
                )}
              </div>
            </div>
            <ChevronRight className="h-3.5 w-3.5 text-neutral-400 shrink-0" />
          </button>
        ))}
      </div>
    </div>
  );
}
