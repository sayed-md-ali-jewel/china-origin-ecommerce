"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { ArrowLeft, Check, Search } from "lucide-react";
import { AccessibleModal } from "./AccessibleModal";
import { COLOR_FAMILIES, COLOR_PRESETS, ColorPreset, findPresetByHex } from "./colorPresets";

interface ColorPickerModalProps {
  open: boolean;
  currentName: string;
  currentHex: string;
  usedColorNames: string[];
  returnFocusRef?: React.RefObject<HTMLElement | null>;
  onClose: () => void;
  onSelectColor: (name: string, hex: string) => void;
}

export function ColorPickerModal({
  open,
  currentName,
  currentHex,
  usedColorNames,
  returnFocusRef,
  onClose,
  onSelectColor,
}: ColorPickerModalProps) {
  const titleId = useId();
  const [step, setStep] = useState<"presets" | "custom">("presets");
  const [search, setSearch] = useState("");
  const [hoveredPreset, setHoveredPreset] = useState<ColorPreset | null>(null);

  // Custom color draft state
  const [customHex, setCustomHex] = useState("#0F766E");
  const [customName, setCustomName] = useState("");
  const [customNameError, setCustomNameError] = useState<string | null>(null);

  const swatchRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const matchedPreset = useMemo(() => findPresetByHex(currentHex), [currentHex]);

  // Reset local UI state whenever modal opens
  useEffect(() => {
    if (!open) return;
    setStep("presets");
    setSearch("");
    setHoveredPreset(matchedPreset || null);
    setCustomHex((currentHex || "#0F766E").toUpperCase());
    setCustomName(matchedPreset ? "" : currentName || "");
    setCustomNameError(null);
  }, [open, currentHex, currentName, matchedPreset]);

  const normalizedUsed = useMemo(
    () => new Set(usedColorNames.map((n) => n.trim().toLowerCase()).filter(Boolean)),
    [usedColorNames]
  );

  const filteredByFamily = useMemo(() => {
    const q = search.trim().toLowerCase();
    return COLOR_FAMILIES.map((family) => ({
      family,
      items: COLOR_PRESETS.filter(
        (p) => p.family === family && (!q || p.name.toLowerCase().includes(q))
      ),
    })).filter((group) => group.items.length > 0);
  }, [search]);

  const flatVisiblePresets = useMemo(
    () => filteredByFamily.flatMap((g) => g.items),
    [filteredByFamily]
  );

  const getColumnCount = () => {
    if (typeof window === "undefined") return 10;
    if (window.innerWidth >= 1024) return 10;
    if (window.innerWidth >= 640) return 6;
    return 5;
  };

  const handleSwatchKeyDown = (e: React.KeyboardEvent, idx: number, preset: ColorPreset) => {
    const cols = getColumnCount();
    let nextIdx: number | null = null;
    if (e.key === "ArrowRight") nextIdx = Math.min(idx + 1, flatVisiblePresets.length - 1);
    else if (e.key === "ArrowLeft") nextIdx = Math.max(idx - 1, 0);
    else if (e.key === "ArrowDown") nextIdx = Math.min(idx + cols, flatVisiblePresets.length - 1);
    else if (e.key === "ArrowUp") nextIdx = Math.max(idx - cols, 0);
    else if (e.key === "Enter") {
      e.preventDefault();
      onSelectColor(preset.name, preset.hex);
      onClose();
      return;
    }

    if (nextIdx !== null && nextIdx !== idx) {
      e.preventDefault();
      const targetBtn = swatchRefs.current[nextIdx];
      targetBtn?.focus();
      setHoveredPreset(flatVisiblePresets[nextIdx] || null);
    }
  };

  const handleCustomHexChange = (raw: string) => {
    let val = raw.trim().toUpperCase();
    if (val && !val.startsWith("#")) val = `#${val}`;
    setCustomHex(val);
  };

  const handleAddCustomColor = () => {
    const trimmed = customName.trim();
    if (trimmed.length < 2 || trimmed.length > 30) {
      setCustomNameError("Enter a color name");
      return;
    }
    const validHex = /^#[0-9A-F]{6}$/i.test(customHex) ? customHex.toUpperCase() : "#0F766E";
    onSelectColor(trimmed, validHex);
    onClose();
  };

  const activeDisplayName =
    hoveredPreset?.name || matchedPreset?.name || (currentName ? `${currentName} (Custom)` : "Select a color");
  const activeIsInUse = hoveredPreset
    ? normalizedUsed.has(hoveredPreset.name.toLowerCase())
    : false;

  // Build index lookup for flat arrow-key navigation
  let runningIdx = 0;

  return (
    <AccessibleModal
      open={open}
      titleId={titleId}
      title={step === "presets" ? "Choose color" : "Add custom color"}
      headerLeft={
        step === "custom" ? (
          <button
            type="button"
            onClick={() => setStep("presets")}
            aria-label="Back to color presets"
            className="w-8 h-8 rounded-[8px] border border-[#E8EAEF] dark:border-zinc-700 text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 inline-flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
        ) : undefined
      }
      onRequestClose={onClose}
      returnFocusRef={returnFocusRef}
      footer={
        step === "presets" ? (
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setCustomNameError(null);
                setStep("custom");
              }}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline rounded-[8px] px-1 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              Can&apos;t find your color? Add custom color
            </button>
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-3.5 rounded-[8px] border border-[#E8EAEF] dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-medium text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              Cancel
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-3.5 rounded-[8px] border border-[#E8EAEF] dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-medium text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleAddCustomColor}
              className="h-9 px-4 rounded-[8px] bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              Add color
            </button>
          </div>
        )
      }
    >
      {step === "presets" ? (
        <div className="space-y-4">
          {/* Search Input */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search clothing colors (e.g. Navy, Olive, Terracotta)..."
              aria-label="Search colors"
              className="w-full h-10 pl-9 pr-3 rounded-[8px] border border-[#E8EAEF] dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          {/* Preset Grid by Family */}
          <div className="space-y-4 max-h-[46vh] overflow-y-auto pr-1">
            {filteredByFamily.length === 0 ? (
              <div className="py-8 text-center space-y-2">
                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  No preset colors match &ldquo;{search}&rdquo;.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCustomName(search.trim().slice(0, 30));
                    setCustomNameError(null);
                    setStep("custom");
                  }}
                  className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-[8px] px-2 py-1"
                >
                  Add &ldquo;{search.trim()}&rdquo; as custom color
                </button>
              </div>
            ) : (
              filteredByFamily.map((group) => (
                <div key={group.family} className="space-y-2">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                    {group.family}
                  </div>
                  <div className="grid grid-cols-5 sm:grid-cols-6 lg:grid-cols-10 gap-2.5">
                    {group.items.map((preset) => {
                      const flatIdx = runningIdx++;
                      const isSelected =
                        (currentHex || "").trim().toLowerCase() === preset.hex.toLowerCase();
                      const isInUse = normalizedUsed.has(preset.name.toLowerCase());

                      // Determine checkmark contrast for light swatches
                      const hexClean = preset.hex.replace("#", "");
                      const r = parseInt(hexClean.slice(0, 2), 16);
                      const g = parseInt(hexClean.slice(2, 4), 16);
                      const b = parseInt(hexClean.slice(4, 6), 16);
                      const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

                      return (
                        <div key={preset.name} className="relative flex flex-col items-center">
                          <button
                            ref={(el) => {
                              swatchRefs.current[flatIdx] = el;
                            }}
                            type="button"
                            onClick={() => {
                              onSelectColor(preset.name, preset.hex);
                              onClose();
                            }}
                            onMouseEnter={() => setHoveredPreset(preset)}
                            onFocus={() => setHoveredPreset(preset)}
                            onKeyDown={(e) => handleSwatchKeyDown(e, flatIdx, preset)}
                            title={isInUse ? `${preset.name} (In use)` : preset.name}
                            aria-label={isInUse ? `${preset.name} (In use)` : preset.name}
                            aria-pressed={isSelected}
                            className={`w-8 h-8 rounded-full shadow-[inset_0_0_0_1px_rgba(0,0,0,0.18)] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.2)] inline-flex items-center justify-center transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-900 ${
                              isSelected ? "ring-2 ring-indigo-600 ring-offset-2 dark:ring-offset-zinc-900" : ""
                            }`}
                            style={{ backgroundColor: preset.hex }}
                          >
                            {isSelected && (
                              <Check
                                className={`w-3.5 h-3.5 stroke-[3] ${
                                  luminance > 0.65 ? "text-slate-900" : "text-white"
                                }`}
                              />
                            )}
                          </button>
                          {isInUse && (
                            <span className="mt-0.5 text-[9px] font-medium text-slate-500 dark:text-zinc-400 leading-none">
                              In use
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Hovered / Selected Color Name Bar (no hex code) */}
          <div className="pt-3 border-t border-[#E8EAEF] dark:border-zinc-800 flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-4 h-4 rounded-full shadow-[inset_0_0_0_1px_rgba(0,0,0,0.18)] shrink-0"
                style={{
                  backgroundColor: hoveredPreset?.hex || currentHex || "#111111",
                }}
              />
              <span className="font-medium text-slate-800 dark:text-zinc-100 truncate">
                {activeDisplayName}
              </span>
            </div>
            {activeIsInUse && (
              <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-zinc-800 text-[11px] font-medium text-slate-600 dark:text-zinc-300 shrink-0">
                In use
              </span>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Native Color Picker + Large Swatch + Hex Input */}
          <div className="flex items-center gap-4 p-3 rounded-[12px] border border-[#E8EAEF] dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-800/30">
            <label className="relative cursor-pointer shrink-0">
              <div
                className="w-14 h-14 rounded-full shadow-[inset_0_0_0_1px_rgba(0,0,0,0.18)] border-2 border-white dark:border-zinc-900"
                style={{
                  backgroundColor: /^#[0-9A-F]{6}$/i.test(customHex) ? customHex : "#0F766E",
                }}
              />
              <input
                type="color"
                value={/^#[0-9A-F]{6}$/i.test(customHex) ? customHex : "#0F766E"}
                onChange={(e) => handleCustomHexChange(e.target.value)}
                aria-label="Pick custom color"
                className="sr-only"
              />
            </label>

            <div className="flex-1 space-y-1.5">
              <label
                htmlFor="custom-color-hex"
                className="block text-xs font-medium text-slate-700 dark:text-zinc-300"
              >
                Color value
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="custom-color-hex"
                  type="text"
                  value={customHex}
                  onChange={(e) => handleCustomHexChange(e.target.value)}
                  maxLength={7}
                  placeholder="#0F766E"
                  className="w-28 h-10 px-3 rounded-[8px] border border-[#E8EAEF] dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-mono text-slate-900 dark:text-zinc-100 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                  Click the swatch to pick or paste a hex value
                </span>
              </div>
            </div>
          </div>

          {/* Custom Color Name Input */}
          <div className="space-y-1.5">
            <label
              htmlFor="custom-color-name"
              className="block text-xs font-medium text-slate-700 dark:text-zinc-300"
            >
              Color name <span className="text-rose-500">*</span>
            </label>
            <input
              id="custom-color-name"
              type="text"
              value={customName}
              onChange={(e) => {
                setCustomName(e.target.value);
                if (customNameError && e.target.value.trim().length >= 2) {
                  setCustomNameError(null);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddCustomColor();
                }
              }}
              maxLength={30}
              placeholder="Dusty teal"
              className={`w-full h-10 px-3 rounded-[8px] border bg-white dark:bg-zinc-900 text-sm text-slate-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 ${
                customNameError
                  ? "border-rose-500 focus:border-rose-500"
                  : "border-[#E8EAEF] dark:border-zinc-700 focus:border-indigo-500"
              }`}
            />
            {customNameError && (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                {customNameError}
              </p>
            )}
          </div>

          {/* Live Preview Chip */}
          <div className="pt-1 flex items-center gap-2 text-xs text-slate-500 dark:text-zinc-400">
            <span>Preview:</span>
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#E8EAEF] dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 font-medium">
              <span
                className="w-3.5 h-3.5 rounded-full shadow-[inset_0_0_0_1px_rgba(0,0,0,0.18)]"
                style={{
                  backgroundColor: /^#[0-9A-F]{6}$/i.test(customHex) ? customHex : "#0F766E",
                }}
              />
              <span>{customName.trim() || "Dusty teal"}</span>
            </span>
          </div>
        </div>
      )}
    </AccessibleModal>
  );
}
