"use client";

import React, { useState } from "react";
import { Pipette, Check, X } from "lucide-react";

const NAMED_COLORS: Array<{ name: string; hex: string }> = [
  { name: "Jet Black", hex: "#111111" },
  { name: "Charcoal", hex: "#374151" },
  { name: "Heather Grey", hex: "#9CA3AF" },
  { name: "Crisp White", hex: "#FFFFFF" },
  { name: "Navy Blue", hex: "#1E3A8A" },
  { name: "Sky Blue", hex: "#38BDF8" },
  { name: "Olive Green", hex: "#4D5D3B" },
  { name: "Khaki", hex: "#C3B091" },
  { name: "Sand Cream", hex: "#E7DFD1" },
  { name: "Camel", hex: "#C19A6B" },
  { name: "Burgundy", hex: "#7F1D1D" },
  { name: "Crimson Red", hex: "#DC2626" },
];

function hexToRgb(hex: string): [number, number, number] | null {
  const clean = hex.replace("#", "").trim();
  if (!/^[0-9A-Fa-f]{6}$/.test(clean)) return null;
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

export function getNearestColorName(hex: string): string | null {
  const rgb = hexToRgb(hex);
  if (!rgb) return null;
  let best = NAMED_COLORS[0].name;
  let bestDist = Infinity;
  for (const c of NAMED_COLORS) {
    const cRgb = hexToRgb(c.hex)!;
    const dist =
      (rgb[0] - cRgb[0]) ** 2 + (rgb[1] - cRgb[1]) ** 2 + (rgb[2] - cRgb[2]) ** 2;
    if (dist < bestDist) {
      bestDist = dist;
      best = c.name;
    }
  }
  return best;
}

interface ColorPickerPopoverProps {
  hex: string;
  currentName: string;
  onHexChange: (nextHex: string) => void;
  onSuggestName: (name: string) => void;
}

export function ColorPickerPopover({
  hex,
  currentName,
  onHexChange,
  onSuggestName,
}: ColorPickerPopoverProps) {
  const [open, setOpen] = useState(false);
  const [hexDraft, setHexDraft] = useState((hex || "#111111").toUpperCase());

  const isValidHex = /^#[0-9A-F]{6}$/i.test(hexDraft);
  const nearestName = getNearestColorName(hexDraft);

  const commitHex = (raw: string) => {
    let val = raw.trim().toUpperCase();
    if (val && !val.startsWith("#")) val = `#${val}`;
    setHexDraft(val);
    if (/^#[0-9A-F]{6}$/.test(val)) {
      onHexChange(val);
    }
  };

  const handleEyedropper = async () => {
    const EyeDropperCtor = (window as any).EyeDropper;
    if (!EyeDropperCtor) return;
    try {
      const result = await new EyeDropperCtor().open();
      if (result?.sRGBHex) {
        commitHex(result.sRGBHex);
      }
    } catch {
      // User cancelled eyedropper
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => {
          setHexDraft((hex || "#111111").toUpperCase());
          setOpen((v) => !v);
        }}
        title="Pick swatch color"
        aria-label="Open color picker"
        className="w-8 h-8 rounded-full border-2 border-white dark:border-zinc-900 ring-1 ring-slate-300 dark:ring-zinc-600 shadow-xs hover:scale-105 transition-transform shrink-0"
        style={{ backgroundColor: hex || "#111111" }}
      />

      {open && (
        <div className="absolute left-0 top-full mt-2 z-40 w-64 p-3.5 rounded-xl bg-white dark:bg-zinc-900 border border-slate-300 dark:border-zinc-700 shadow-none space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-800 dark:text-zinc-100">
              Swatch Color
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1 text-slate-400 hover:text-slate-600"
              aria-label="Close color picker"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Native Picker + Hex Input + Eyedropper */}
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={isValidHex ? hexDraft : "#111111"}
              onChange={(e) => commitHex(e.target.value)}
              className="w-10 h-9 rounded-lg border border-slate-200 cursor-pointer p-0.5 bg-white shrink-0"
            />
            <input
              type="text"
              value={hexDraft}
              onChange={(e) => commitHex(e.target.value)}
              maxLength={7}
              placeholder="#1E3A8A"
              className={`flex-1 h-9 px-2.5 text-xs font-mono uppercase ${
                !isValidHex ? "!border-rose-500" : ""
              }`}
            />
            {typeof window !== "undefined" && "EyeDropper" in window && (
              <button
                type="button"
                onClick={handleEyedropper}
                title="Eyedropper"
                className="w-9 h-9 rounded-lg border border-slate-200 dark:border-zinc-700 flex items-center justify-center text-slate-600 hover:text-indigo-600"
              >
                <Pipette className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {!isValidHex && (
            <p className="text-[11px] text-rose-600">Enter a valid 6-digit hex (e.g. #1E3A8A)</p>
          )}

          {/* Nearest Color Name Suggestion */}
          {nearestName && nearestName.toLowerCase() !== currentName.trim().toLowerCase() && (
            <button
              type="button"
              onClick={() => onSuggestName(nearestName)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-[11px] font-medium flex items-center justify-between hover:bg-indigo-100 transition-colors"
            >
              <span>Looks like {nearestName}</span>
              <span className="font-semibold">Use</span>
            </button>
          )}

          {/* Palette Grid */}
          <div className="grid grid-cols-6 gap-1.5 pt-1 border-t border-slate-100 dark:border-zinc-800">
            {NAMED_COLORS.map((c) => {
              const active = hexDraft === c.hex.toUpperCase();
              return (
                <button
                  key={c.name}
                  type="button"
                  title={c.name}
                  onClick={() => {
                    commitHex(c.hex);
                    if (!currentName || currentName.startsWith("Color ")) {
                      onSuggestName(c.name);
                    }
                  }}
                  className="w-7 h-7 rounded-full border border-slate-300 dark:border-zinc-600 flex items-center justify-center hover:scale-110 transition-transform"
                  style={{ backgroundColor: c.hex }}
                >
                  {active && (
                    <Check
                      className={`w-3.5 h-3.5 ${
                        c.hex === "#FFFFFF" ? "text-slate-900" : "text-white"
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
