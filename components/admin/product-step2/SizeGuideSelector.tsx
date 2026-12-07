"use client";

import React, { useState } from "react";
import { Check, Plus, Trash2, Table2, ChevronDown, ChevronUp } from "lucide-react";

export interface SavedSizeGuideItem {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  headers: string[];
  rows: string[][];
}

interface SizeGuideSelectorProps {
  savedSizeGuides: SavedSizeGuideItem[];
  selectedSlug: string;
  onSelect: (slug: string) => void;
  customSizeGuide: { headers: string[]; rows: string[][] };
  onAddColumn: () => void;
  onRemoveColumn: (colIdx: number) => void;
  onUpdateHeader: (colIdx: number, val: string) => void;
  onAddRow: () => void;
  onRemoveRow: (rowIdx: number) => void;
  onUpdateCell: (rowIdx: number, colIdx: number, val: string) => void;
}

export function SizeGuideSelector({
  savedSizeGuides,
  selectedSlug,
  onSelect,
  customSizeGuide,
  onAddColumn,
  onRemoveColumn,
  onUpdateHeader,
  onAddRow,
  onRemoveRow,
  onUpdateCell,
}: SizeGuideSelectorProps) {
  const [previewGuideId, setPreviewGuideId] = useState<string | null>(null);

  const selectedSaved = savedSizeGuides.find((g) => g.slug === selectedSlug);
  const previewedGuide =
    savedSizeGuides.find((g) => g._id === previewGuideId) || selectedSaved || null;

  return (
    <div className="space-y-3">
      <div
        role="radiogroup"
        aria-label="Storefront Size Guide Chart"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5"
      >
        {savedSizeGuides.map((guide) => {
          const selected = selectedSlug === guide.slug;
          const isPreviewing = previewGuideId === guide._id;
          return (
            <div
              key={guide._id}
              role="radio"
              aria-checked={selected}
              tabIndex={0}
              onClick={() => onSelect(guide.slug)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelect(guide.slug);
                }
              }}
              className={`group relative p-3.5 rounded-xl border text-left cursor-pointer transition-all duration-150 ${
                selected
                  ? "bg-indigo-50/70 dark:bg-indigo-950/40 border-indigo-600 ring-1 ring-indigo-600/20"
                  : "bg-slate-50/60 dark:bg-zinc-800/40 border-slate-200 dark:border-zinc-700 hover:border-indigo-300 dark:hover:border-zinc-600 hover:-translate-y-0.5"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-xs font-semibold text-slate-900 dark:text-zinc-100 block truncate">
                    {guide.name}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-zinc-400 block mt-0.5 truncate">
                    {guide.description || `${guide.rows.length} sizes`}
                  </span>
                </div>
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                    selected
                      ? "bg-indigo-600 text-white"
                      : "border border-slate-300 dark:border-zinc-600 bg-white dark:bg-zinc-900"
                  }`}
                >
                  {selected && <Check className="w-3 h-3" />}
                </span>
              </div>

              {guide.rows?.length > 0 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setPreviewGuideId(isPreviewing ? null : guide._id);
                  }}
                  className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  <Table2 className="w-3 h-3" />
                  <span>{isPreviewing ? "Hide table" : "Preview table"}</span>
                  {isPreviewing ? (
                    <ChevronUp className="w-3 h-3" />
                  ) : (
                    <ChevronDown className="w-3 h-3" />
                  )}
                </button>
              )}
            </div>
          );
        })}

        {[
          {
            id: "custom",
            title: "Custom Chart",
            desc: "Build a one-off dynamic table",
          },
          {
            id: "none",
            title: "No Size Guide",
            desc: "Hide size modal on storefront",
          },
        ].map((opt) => {
          const selected = selectedSlug === opt.id;
          return (
            <div
              key={opt.id}
              role="radio"
              aria-checked={selected}
              tabIndex={0}
              onClick={() => onSelect(opt.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelect(opt.id);
                }
              }}
              className={`p-3.5 rounded-xl border text-left cursor-pointer transition-all duration-150 ${
                selected
                  ? "bg-indigo-50/70 dark:bg-indigo-950/40 border-indigo-600 ring-1 ring-indigo-600/20"
                  : "bg-slate-50/60 dark:bg-zinc-800/40 border-slate-200 dark:border-zinc-700 hover:border-indigo-300 dark:hover:border-zinc-600 hover:-translate-y-0.5"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-xs font-semibold text-slate-900 dark:text-zinc-100 block truncate">
                    {opt.title}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-zinc-400 block mt-0.5 truncate">
                    {opt.desc}
                  </span>
                </div>
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                    selected
                      ? "bg-indigo-600 text-white"
                      : "border border-slate-300 dark:border-zinc-600 bg-white dark:bg-zinc-900"
                  }`}
                >
                  {selected && <Check className="w-3 h-3" />}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Expandable Preview Table for Saved Size Guide */}
      {previewedGuide && selectedSlug !== "custom" && selectedSlug !== "none" && (
        <div className="p-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-800/30 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-700 dark:text-zinc-200">
              Preview: {previewedGuide.name}
            </span>
            <span className="text-[11px] text-slate-400">
              {previewedGuide.rows.length} sizes
            </span>
          </div>
          <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="bg-slate-50 dark:bg-zinc-800 border-b border-slate-200 dark:border-zinc-700">
                  {previewedGuide.headers.map((h, i) => (
                    <th key={i} className="py-1.5 px-2.5 font-semibold text-slate-600 dark:text-zinc-300">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                {previewedGuide.rows.slice(0, 5).map((r, rIdx) => (
                  <tr key={rIdx}>
                    {r.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className={`py-1.5 px-2.5 ${
                          cIdx === 0 ? "font-semibold text-slate-900 dark:text-zinc-100" : "text-slate-600 dark:text-zinc-300"
                        }`}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Dynamic Custom Size Guide Builder */}
      {selectedSlug === "custom" && (
        <div className="p-4 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50/50 dark:bg-zinc-800/20 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h4 className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
                Custom Size Guide Builder
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                Click any cell to edit measurements or column headers directly.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onAddColumn}
                className="inline-flex items-center gap-1 h-8 px-3 rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 text-xs font-medium text-slate-700 dark:text-zinc-200 transition-colors"
              >
                <Plus className="w-3.5 h-3.5 text-indigo-600" />
                <span>Add Column</span>
              </button>
              <button
                type="button"
                onClick={onAddRow}
                className="inline-flex items-center gap-1 h-8 px-3 rounded-[5px] bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Size Row</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-900">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/90 dark:bg-zinc-800/70 border-b border-slate-200 dark:border-zinc-700 divide-x divide-slate-200/80 dark:divide-zinc-700">
                  {customSizeGuide.headers.map((header, colIdx) => (
                    <th key={colIdx} className="p-0 min-w-[120px] group">
                      <div className="flex items-center">
                        <input
                          type="text"
                          value={header}
                          onChange={(e) => onUpdateHeader(colIdx, e.target.value)}
                          placeholder={`Column ${colIdx + 1}`}
                          className="!border-0 !bg-transparent !ring-0 !shadow-none w-full h-9 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-zinc-200 focus:bg-blue-50/40 dark:focus:bg-blue-950/20 focus:outline-none"
                        />
                        {customSizeGuide.headers.length > 2 && (
                          <button
                            type="button"
                            onClick={() => onRemoveColumn(colIdx)}
                            className="p-1.5 mr-1 text-slate-300 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                            title="Remove column"
                            aria-label="Remove column"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </th>
                  ))}
                  <th className="p-0 w-11 text-center text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Del
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                {customSizeGuide.rows.map((row, rowIdx) => (
                  <tr
                    key={rowIdx}
                    className="divide-x divide-slate-100 dark:divide-zinc-800 hover:bg-slate-50/60 dark:hover:bg-zinc-800/30 transition-colors"
                  >
                    {customSizeGuide.headers.map((_, colIdx) => (
                      <td key={colIdx} className="p-0">
                        <input
                          type="text"
                          value={row[colIdx] || ""}
                          onChange={(e) => onUpdateCell(rowIdx, colIdx, e.target.value)}
                          placeholder={colIdx === 0 ? "e.g. XL" : 'e.g. 42 - 44"'}
                          className={`!border-0 !bg-transparent !ring-0 !shadow-none w-full h-9 px-3 text-xs text-slate-800 dark:text-zinc-200 focus:bg-blue-50/40 dark:focus:bg-blue-950/20 focus:outline-none ${
                            colIdx === 0 ? "font-semibold text-slate-900 dark:text-zinc-100" : ""
                          }`}
                        />
                      </td>
                    ))}
                    <td className="p-0 text-center">
                      <button
                        type="button"
                        onClick={() => onRemoveRow(rowIdx)}
                        className="p-1.5 text-slate-400 hover:text-rose-500 rounded transition-colors"
                        title="Remove row"
                        aria-label="Remove row"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
