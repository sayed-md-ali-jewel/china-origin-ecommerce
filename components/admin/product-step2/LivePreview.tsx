"use client";

import React, { useState } from "react";
import { Check, X, Eye, Ruler, Sparkles } from "lucide-react";

interface LivePreviewProps {
  title: string;
  brand: string;
  subCategory: string;
  description: string;
  fabricSpecs: string;
  fitGuide: string;
  sizeGuideLabel: string;
  bulletPoints: string[];
}

export function LivePreview({
  title,
  brand,
  subCategory,
  description,
  fabricSpecs,
  fitGuide,
  sizeGuideLabel,
  bulletPoints,
}: LivePreviewProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const cleanBullets = bulletPoints.filter((b) => b.trim().length > 0);
  const checklist = [
    { label: "Description", done: description.trim().length > 0 },
    { label: "Fabric Specs", done: fabricSpecs.trim().length > 0 },
    { label: "Fit Notes", done: fitGuide.trim().length > 0 },
    { label: "Size Guide", done: Boolean(sizeGuideLabel) },
    { label: `Bullets (${cleanBullets.length}/8)`, done: cleanBullets.length > 0 },
  ];

  const completedCount = checklist.filter((c) => c.done).length;

  const content = (
    <div className="space-y-4">
      {/* Completion Checklist */}
      <div className="bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-2xl p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
            Step Completion
          </h4>
          <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
            {completedCount}/{checklist.length} Ready
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {checklist.map((item) => (
            <span
              key={item.label}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium border ${
                item.done
                  ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300"
                  : "bg-slate-50 dark:bg-zinc-800/60 border-slate-200 dark:border-zinc-700 text-slate-500 dark:text-zinc-400"
              }`}
            >
              {item.done ? (
                <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <X className="w-3 h-3 text-slate-400" />
              )}
              <span>{item.label}</span>
            </span>
          ))}
        </div>
      </div>

      {/* Storefront Live Preview */}
      <div className="bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <Eye className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-zinc-200">
              Storefront Preview
            </span>
          </div>
          <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-300">
            Live
          </span>
        </div>

        <div className="space-y-3">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400 font-medium">
              {brand || "Brand"} &bull; {subCategory || "Apparel"}
            </p>
            <h4 className="text-base font-semibold text-slate-900 dark:text-zinc-50 mt-0.5">
              {title || "Untitled Apparel Style"}
            </h4>
          </div>

          <p className="text-xs text-slate-600 dark:text-zinc-300 leading-relaxed whitespace-pre-line">
            {description.trim() ||
              "Your garment overview and marketing copy will appear here as you type..."}
          </p>

          {(fabricSpecs.trim() || fitGuide.trim()) && (
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-800/50 border border-slate-100 dark:border-zinc-800 space-y-2 text-xs">
              {fabricSpecs.trim() && (
                <div>
                  <span className="font-semibold text-slate-700 dark:text-zinc-200">
                    Fabric:{" "}
                  </span>
                  <span className="text-slate-600 dark:text-zinc-300">{fabricSpecs}</span>
                </div>
              )}
              {fitGuide.trim() && (
                <div>
                  <span className="font-semibold text-slate-700 dark:text-zinc-200">
                    Fit:{" "}
                  </span>
                  <span className="text-slate-600 dark:text-zinc-300">{fitGuide}</span>
                </div>
              )}
            </div>
          )}

          <div className="flex items-center gap-1.5 text-xs text-indigo-600 dark:text-indigo-400 font-medium">
            <Ruler className="w-3.5 h-3.5" />
            <span>Size Guide: {sizeGuideLabel}</span>
          </div>

          {cleanBullets.length > 0 && (
            <ul className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-zinc-800">
              {cleanBullets.map((b, i) => (
                <li
                  key={i}
                  className="flex items-start gap-2 text-xs text-slate-600 dark:text-zinc-300"
                >
                  <Sparkles className="w-3 h-3 text-indigo-500 mt-0.5 shrink-0" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Preview */}
      <div className="hidden lg:block lg:sticky lg:top-20">{content}</div>

      {/* Mobile Preview Trigger + Modal */}
      <div className="lg:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="w-full h-10 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-300 text-xs font-semibold inline-flex items-center justify-center gap-2"
        >
          <Eye className="w-4 h-4" />
          <span>Preview Storefront View ({completedCount}/{checklist.length} Ready)</span>
        </button>

        {mobileOpen && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
            onClick={() => setMobileOpen(false)}
          >
            <div
              className="w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-2xl bg-slate-50 dark:bg-zinc-950 p-4 space-y-3"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-900 dark:text-zinc-50">
                  Storefront Live Preview
                </span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
                  aria-label="Close preview"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {content}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
