"use client";

import React, { useMemo, useState } from "react";
import { X, Ruler, UserCheck, Sparkles } from "lucide-react";

interface SizeGuideDrawerProps {
  open: boolean;
  onClose: () => void;
  category: string;
  fitGuide?: string;
  customSizeGuide?: {
    unit?: string;
    columns?: string[];
    rows?: string[][];
    fitNotes?: string;
  } | null;
  availableSizes: string[];
  onApplySuggestedSize?: (sizeName: string) => void;
}

const DEFAULT_CHART = {
  columns: ["Size", "Chest (in)", "Waist (in)", "Length (in)"],
  rows: [
    ["28 / XS", "34–36", "28–29", "39"],
    ["30 / S", "36–38", "30–31", "40"],
    ["32 / M", "38–40", "32–33", "41"],
    ["34 / L", "40–42", "34–35", "41.5"],
    ["36 / XL", "42–44", "36–37", "42"],
    ["38 / 2XL", "44–46", "38–40", "42.5"],
  ],
};

export function SizeGuideDrawer({
  open,
  onClose,
  category,
  fitGuide,
  customSizeGuide,
  availableSizes,
  onApplySuggestedSize,
}: SizeGuideDrawerProps) {
  const [heightCm, setHeightCm] = useState(175);
  const [weightKg, setWeightKg] = useState(72);

  const recommendedSize = useMemo(() => {
    const bmiProxy = weightKg / Math.pow(heightCm / 100, 2);
    let idx = 2; // M / 32
    if (weightKg < 58 || bmiProxy < 19.5) idx = 0;
    else if (weightKg < 68 || bmiProxy < 21.5) idx = 1;
    else if (weightKg < 78 || bmiProxy < 24) idx = 2;
    else if (weightKg < 88 || bmiProxy < 26.5) idx = 3;
    else if (weightKg < 98) idx = 4;
    else idx = 5;

    if (availableSizes.length > 0) {
      const clampedIdx = Math.min(idx, availableSizes.length - 1);
      return availableSizes[clampedIdx];
    }
    return ["XS", "S", "M", "L", "XL", "2XL"][idx];
  }, [heightCm, weightKg, availableSizes]);

  if (!open) return null;

  const columns =
    customSizeGuide?.columns && customSizeGuide.columns.length > 0
      ? customSizeGuide.columns
      : DEFAULT_CHART.columns;
  const rows =
    customSizeGuide?.rows && customSizeGuide.rows.length > 0
      ? customSizeGuide.rows
      : DEFAULT_CHART.rows;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Size Guide & Fit Recommender"
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs"
    >
      <div className="h-full w-full max-w-lg overflow-y-auto bg-white p-6 shadow-2xl dark:bg-zinc-950 dark:text-zinc-100 space-y-6">
        <div className="flex items-center justify-between border-b border-zinc-200 pb-4 dark:border-zinc-800">
          <div className="flex items-center gap-2.5">
            <Ruler className="h-5 w-5 text-amber-600" />
            <div>
              <h2 className="font-serif text-lg font-bold text-zinc-950 dark:text-white">
                Size Guide &amp; Fit
              </h2>
              <p className="text-xs text-zinc-500 capitalize">
                {category} Atelier Measurements
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close size guide"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-zinc-200 hover:bg-zinc-100 dark:border-zinc-800 dark:hover:bg-zinc-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Model Info */}
        <div className="flex items-start gap-3 rounded-xl border border-amber-200/80 bg-amber-50/60 p-3.5 text-xs dark:border-amber-900/40 dark:bg-amber-950/20">
          <UserCheck className="h-4 w-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-zinc-900 dark:text-zinc-100">
              Model &amp; Fit Reference
            </p>
            <p className="mt-0.5 text-zinc-600 dark:text-zinc-300">
              {fitGuide ||
                customSizeGuide?.fitNotes ||
                "Model is 6'1\" (185 cm) wearing size 32 / M. Tailored modern silhouette."}
            </p>
          </div>
        </div>

        {/* Interactive Fit Recommender */}
        <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 space-y-3 dark:border-zinc-800 dark:bg-zinc-900/60">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-800 dark:text-zinc-200">
            <Sparkles className="h-3.5 w-3.5 text-amber-600" />
            <span>Fit Recommender</span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                Height: <strong className="text-zinc-900 dark:text-white">{heightCm} cm</strong>
              </label>
              <input
                type="range"
                min={150}
                max={200}
                value={heightCm}
                onChange={(e) => setHeightCm(Number(e.target.value))}
                className="w-full accent-zinc-900 dark:accent-amber-500"
              />
            </div>
            <div>
              <label className="block font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                Weight: <strong className="text-zinc-900 dark:text-white">{weightKg} kg</strong>
              </label>
              <input
                type="range"
                min={45}
                max={120}
                value={weightKg}
                onChange={(e) => setWeightKg(Number(e.target.value))}
                className="w-full accent-zinc-900 dark:accent-amber-500"
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg bg-white px-3.5 py-2.5 border border-zinc-200 dark:bg-zinc-950 dark:border-zinc-800">
            <span className="text-xs text-zinc-600 dark:text-zinc-300">
              Recommended Size:{" "}
              <strong className="text-sm text-zinc-950 dark:text-white">
                {recommendedSize}
              </strong>
            </span>
            {onApplySuggestedSize && (
              <button
                type="button"
                onClick={() => {
                  onApplySuggestedSize(recommendedSize);
                  onClose();
                }}
                className="rounded-lg bg-zinc-950 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950"
              >
                Select {recommendedSize}
              </button>
            )}
          </div>
        </div>

        {/* Size Chart Table */}
        <div className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
            Garment Measurement Chart
          </h3>
          <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-zinc-100/80 dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
                  {columns.map((col) => (
                    <th
                      key={col}
                      className="px-3 py-2.5 font-semibold text-zinc-700 dark:text-zinc-300"
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {rows.map((r, idx) => (
                  <tr key={idx} className="hover:bg-zinc-50 dark:hover:bg-zinc-900/40">
                    {r.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className={`px-3 py-2.5 tabular-nums ${
                          cIdx === 0
                            ? "font-semibold text-zinc-900 dark:text-white"
                            : "text-zinc-600 dark:text-zinc-300"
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

        {/* How to Measure */}
        <div className="rounded-xl border border-zinc-200 p-4 space-y-2 text-xs text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
          <h4 className="font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-200">
            How to Measure
          </h4>
          <p>
            <strong>Chest:</strong> Measure horizontally around the fullest part of your chest.
          </p>
          <p>
            <strong>Waist:</strong> Measure around your natural waistline where trousers sit comfortably.
          </p>
          <p>
            <strong>Length:</strong> Measure from the top of the shoulder/waistband down to the hem.
          </p>
        </div>
      </div>
    </div>
  );
}
