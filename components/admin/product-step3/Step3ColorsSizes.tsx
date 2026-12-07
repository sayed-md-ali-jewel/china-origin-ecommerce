"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Palette,
  Ruler,
  Plus,
  Check,
  AlertTriangle,
  ArrowUpDown,
  Sparkles,
  Undo2,
  X,
  Tag,
} from "lucide-react";
import { IProductColor, IProductSize, IProductVariant } from "@/types";
import { SectionCard } from "../product-step2/SectionCard";
import { ColorCard } from "./ColorCard";
import SizeTile from "./SizeTile";
import VariantMatrix from "./VariantMatrix";

const COLOR_PRESETS = [
  { name: "Navy Blue", hex: "#1E3A8A" },
  { name: "Heather Grey", hex: "#9CA3AF" },
  { name: "Charcoal", hex: "#374151" },
  { name: "Olive Green", hex: "#4D5D3B" },
  { name: "Burgundy", hex: "#7F1D1D" },
  { name: "Sand Cream", hex: "#E7DFD1" },
  { name: "Sky Blue", hex: "#38BDF8" },
];

const LETTER_SIZE_ORDER = ["XXS", "XS", "S", "M", "L", "XL", "2XL", "XXL", "3XL", "XXXL", "4XL"];

function getSizePresets(subCategory: string): string[] {
  const lower = (subCategory || "").toLowerCase();
  if (
    lower.includes("pant") ||
    lower.includes("jean") ||
    lower.includes("chino") ||
    lower.includes("trouser") ||
    lower.includes("jogger") ||
    lower.includes("short") ||
    lower.includes("denim") ||
    lower.includes("bottom")
  ) {
    return ["28", "30", "32", "34", "36", "38", "40", "42", "44", "46", "48", "50"];
  }
  return ["XS", "S", "M", "L", "XL", "2XL", "3XL", "4XL"];
}

function isNumericSize(label: string): boolean {
  return /^\d+(\.\d+)?$/.test(label.trim());
}

interface Step3ColorsSizesProps {
  colors: IProductColor[];
  setColors: React.Dispatch<React.SetStateAction<IProductColor[]>>;
  sizes: IProductSize[];
  setSizes: React.Dispatch<React.SetStateAction<IProductSize[]>>;
  variants: IProductVariant[];
  setVariants: React.Dispatch<React.SetStateAction<IProductVariant[]>>;
  formData: {
    title: string;
    subCategory: string;
    basePrice: string | number;
    salePrice: string | number;
    styleId: string;
  };
  markDirty: () => void;
  validationError?: { section: "colors" | "sizes"; message: string } | null;
  excludedVariantKeys?: Set<string>;
  setExcludedVariantKeys?: React.Dispatch<React.SetStateAction<Set<string>>>;
}

type UndoState =
  | { type: "color"; item: IProductColor; index: number }
  | { type: "size"; item: IProductSize; index: number }
  | null;

export default function Step3ColorsSizes({
  colors,
  setColors,
  sizes,
  setSizes,
  variants,
  setVariants,
  formData,
  markDirty,
  validationError,
  excludedVariantKeys,
  setExcludedVariantKeys,
}: Step3ColorsSizesProps) {
  const [dragColorIdx, setDragColorIdx] = useState<number | null>(null);
  const [dragSizeIdx, setDragSizeIdx] = useState<number | null>(null);
  const [undoState, setUndoState] = useState<UndoState>(null);
  const [bulkPriceOpen, setBulkPriceOpen] = useState(false);
  const [bulkPriceValue, setBulkPriceValue] = useState("");
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const effectiveBasePrice = useMemo(() => {
    const sale = Number(formData.salePrice);
    const base = Number(formData.basePrice);
    if (!Number.isNaN(sale) && sale > 0) return sale;
    if (!Number.isNaN(base) && base > 0) return base;
    return 0;
  }, [formData.basePrice, formData.salePrice]);

  const sizePresets = useMemo(
    () => getSizePresets(formData.subCategory),
    [formData.subCategory]
  );

  useEffect(() => {
    return () => {
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    };
  }, []);

  const triggerUndoToast = (next: UndoState) => {
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    setUndoState(next);
    undoTimerRef.current = setTimeout(() => {
      setUndoState(null);
    }, 5000);
  };

  const handleUndo = () => {
    if (!undoState) return;
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    if (undoState.type === "color") {
      setColors((prev) => {
        const next = [...prev];
        next.splice(Math.min(undoState.index, next.length), 0, undoState.item);
        return next.map((c, idx) => ({ ...c, order: idx }));
      });
    } else {
      setSizes((prev) => {
        const next = [...prev];
        next.splice(Math.min(undoState.index, next.length), 0, undoState.item);
        return next.map((s, idx) => ({ ...s, order: idx }));
      });
    }
    markDirty();
    setUndoState(null);
  };

  // Duplicate checks
  const duplicateColorNames = useMemo(() => {
    const counts = new Map<string, number>();
    colors.forEach((c) => {
      const key = c.name.trim().toLowerCase();
      if (key) counts.set(key, (counts.get(key) || 0) + 1);
    });
    return new Set(
      Array.from(counts.entries())
        .filter(([, count]) => count > 1)
        .map(([name]) => name)
    );
  }, [colors]);

  const duplicateSizeLabels = useMemo(() => {
    const counts = new Map<string, number>();
    sizes.forEach((s) => {
      const key = s.name.trim().toLowerCase();
      if (key) counts.set(key, (counts.get(key) || 0) + 1);
    });
    return new Set(
      Array.from(counts.entries())
        .filter(([, count]) => count > 1)
        .map(([label]) => label)
    );
  }, [sizes]);

  const sameImageMap = useMemo(() => {
    const map = new Map<number, string>();
    colors.forEach((c, idx) => {
      const img = c.images?.[0]?.trim();
      if (!img) return;
      const other = colors.find((o, oIdx) => oIdx !== idx && o.images?.[0]?.trim() === img);
      if (other) {
        map.set(idx, other.name || `Color ${colors.indexOf(other) + 1}`);
      }
    });
    return map;
  }, [colors]);

  // Color handlers
  const handleAddCustomColor = () => {
    setColors((prev) => [
      ...prev,
      { name: "", hex: "#111827", images: [], order: prev.length, priceOverride: null },
    ]);
    markDirty();
  };

  const handleToggleColorPreset = (preset: { name: string; hex: string }) => {
    const existingIdx = colors.findIndex(
      (c) => c.name.trim().toLowerCase() === preset.name.toLowerCase()
    );
    if (existingIdx !== -1) {
      const removed = colors[existingIdx];
      setColors((prev) =>
        prev.filter((_, i) => i !== existingIdx).map((c, idx) => ({ ...c, order: idx }))
      );
      markDirty();
      triggerUndoToast({ type: "color", item: removed, index: existingIdx });
    } else {
      setColors((prev) => [
        ...prev,
        {
          name: preset.name,
          hex: preset.hex,
          images: [],
          order: prev.length,
          priceOverride: null,
        },
      ]);
      markDirty();
    }
  };

  const handleUpdateColor = (
    index: number,
    field: keyof IProductColor,
    value: any
  ) => {
    setColors((prev) =>
      prev.map((c, i) => (i === index ? { ...c, [field]: value } : c))
    );
    markDirty();
  };

  const handleRemoveColor = (index: number) => {
    const removed = colors[index];
    setColors((prev) =>
      prev.filter((_, i) => i !== index).map((c, idx) => ({ ...c, order: idx }))
    );
    markDirty();
    if (removed) {
      triggerUndoToast({ type: "color", item: removed, index });
    }
  };

  const handleMoveColorKeyboard = (index: number, direction: "up" | "down") => {
    const target = direction === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= colors.length) return;
    setColors((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next.map((c, idx) => ({ ...c, order: idx }));
    });
    markDirty();
  };

  const handleColorDrop = (targetIdx: number) => {
    if (dragColorIdx === null || dragColorIdx === targetIdx) {
      setDragColorIdx(null);
      return;
    }
    setColors((prev) => {
      const next = [...prev];
      const [moved] = next.splice(dragColorIdx, 1);
      next.splice(targetIdx, 0, moved);
      return next.map((c, idx) => ({ ...c, order: idx }));
    });
    markDirty();
    setDragColorIdx(null);
  };

  const handleSetPrimaryColor = (index: number) => {
    if (index === 0) return;
    setColors((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.unshift(moved);
      return next.map((c, idx) => ({ ...c, order: idx }));
    });
    markDirty();
  };

  const handleColorImageUpload = async (index: number, file: File) => {
    try {
      const payload = new FormData();
      payload.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: payload });
      if (res.ok) {
        const data = await res.json();
        if (data?.url) {
          setColors((prev) =>
            prev.map((c, i) =>
              i === index ? { ...c, images: [data.url, ...c.images.slice(1)] } : c
            )
          );
          markDirty();
          return;
        }
      }
    } catch {
      // Fallback to FileReader below
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        const dataUrl = reader.result;
        setColors((prev) =>
          prev.map((c, i) =>
            i === index ? { ...c, images: [dataUrl, ...c.images.slice(1)] } : c
          )
        );
        markDirty();
      }
    };
    reader.readAsDataURL(file);
  };

  // Size handlers
  const handleAddCustomSize = () => {
    setSizes((prev) => [
      ...prev,
      { name: "", order: prev.length, priceOverride: null },
    ]);
    markDirty();
  };

  const handleToggleSizePreset = (label: string) => {
    const existingIdx = sizes.findIndex(
      (s) => s.name.trim().toLowerCase() === label.toLowerCase()
    );
    if (existingIdx !== -1) {
      const removed = sizes[existingIdx];
      setSizes((prev) =>
        prev.filter((_, i) => i !== existingIdx).map((s, idx) => ({ ...s, order: idx }))
      );
      markDirty();
      triggerUndoToast({ type: "size", item: removed, index: existingIdx });
    } else {
      setSizes((prev) => [
        ...prev,
        { name: label, order: prev.length, priceOverride: null },
      ]);
      markDirty();
    }
  };

  const handleSelectAllPresets = () => {
    setSizes((prev) => {
      const existing = new Set(prev.map((s) => s.name.trim().toLowerCase()));
      const additions = sizePresets
        .filter((p) => !existing.has(p.toLowerCase()))
        .map((name, idx) => ({ name, order: prev.length + idx, priceOverride: null }));
      return [...prev, ...additions];
    });
    markDirty();
  };

  const handleClearAllSizes = () => {
    setSizes([]);
    markDirty();
  };

  const handleSortSizesAscending = () => {
    setSizes((prev) => {
      const next = [...prev];
      next.sort((a, b) => {
        const la = a.name.trim().toUpperCase();
        const lb = b.name.trim().toUpperCase();
        const na = isNumericSize(la);
        const nb = isNumericSize(lb);
        if (na && nb) return Number(la) - Number(lb);
        if (na && !nb) return -1;
        if (!na && nb) return 1;
        const ia = LETTER_SIZE_ORDER.indexOf(la);
        const ib = LETTER_SIZE_ORDER.indexOf(lb);
        if (ia !== -1 && ib !== -1) return ia - ib;
        if (ia !== -1) return -1;
        if (ib !== -1) return 1;
        return la.localeCompare(lb);
      });
      return next.map((s, idx) => ({ ...s, order: idx }));
    });
    markDirty();
  };

  const handleApplyBulkSizePrice = () => {
    const parsed = bulkPriceValue.trim() === "" ? null : Number(bulkPriceValue);
    if (parsed !== null && (Number.isNaN(parsed) || parsed < 0)) return;
    setSizes((prev) => prev.map((s) => ({ ...s, priceOverride: parsed })));
    markDirty();
    setBulkPriceOpen(false);
    setBulkPriceValue("");
  };

  const handleUpdateSize = (
    index: number,
    field: keyof IProductSize,
    value: string | number | null
  ) => {
    setSizes((prev) =>
      prev.map((s, i) => (i === index ? { ...s, [field]: value } : s))
    );
    markDirty();
  };

  const handleRemoveSize = (index: number) => {
    const removed = sizes[index];
    setSizes((prev) =>
      prev.filter((_, i) => i !== index).map((s, idx) => ({ ...s, order: idx }))
    );
    markDirty();
    if (removed) {
      triggerUndoToast({ type: "size", item: removed, index });
    }
  };

  const handleMoveSizeKeyboard = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= sizes.length) return;
    setSizes((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next.map((s, idx) => ({ ...s, order: idx }));
    });
    markDirty();
  };

  const handleSizeDrop = (targetIdx: number) => {
    if (dragSizeIdx === null || dragSizeIdx === targetIdx) {
      setDragSizeIdx(null);
      return;
    }
    setSizes((prev) => {
      const next = [...prev];
      const [moved] = next.splice(dragSizeIdx, 1);
      next.splice(targetIdx, 0, moved);
      return next.map((s, idx) => ({ ...s, order: idx }));
    });
    markDirty();
    setDragSizeIdx(null);
  };

  // Variant matrix toggle
  const handleToggleVariant = (color: IProductColor, sizeName: string) => {
    const colorKey = color._id || color.name;
    const pairKey = `${colorKey}_${sizeName}`;
    const exists = variants.some(
      (v) =>
        (v.colorId === color._id ||
          v.colorId.trim().toLowerCase() === color.name.trim().toLowerCase()) &&
        v.size.trim().toLowerCase() === sizeName.trim().toLowerCase()
    );

    if (setExcludedVariantKeys) {
      setExcludedVariantKeys((prev) => {
        const next = new Set(prev);
        if (exists) next.add(pairKey);
        else next.delete(pairKey);
        return next;
      });
    }

    setVariants((prev) => {
      if (exists) {
        return prev.filter(
          (v) =>
            !(
              (v.colorId === color._id ||
                v.colorId.trim().toLowerCase() === color.name.trim().toLowerCase()) &&
              v.size.trim().toLowerCase() === sizeName.trim().toLowerCase()
            )
        );
      }
      const prefix = (formData.styleId || "SKU").toUpperCase().replace(/[^A-Z0-9]/g, "");
      const sku = `${prefix}-${color.name.slice(0, 3).toUpperCase()}-${sizeName.toUpperCase()}`;
      return [
        ...prev,
        {
          colorId: colorKey,
          size: sizeName,
          sku,
          stock: 0,
          priceOverride: null,
        },
      ];
    });
    markDirty();
  };

  const handleSelectAllSizesForColor = (color: IProductColor) => {
    const colorKey = color._id || color.name;
    if (setExcludedVariantKeys) {
      setExcludedVariantKeys((prev) => {
        const next = new Set(prev);
        sizes.forEach((s) => next.delete(`${colorKey}_${s.name}`));
        return next;
      });
    }
    setVariants((prev) => {
      const next = [...prev];
      const prefix = (formData.styleId || "SKU").toUpperCase().replace(/[^A-Z0-9]/g, "");
      sizes.forEach((s) => {
        const exists = next.some(
          (v) =>
            (v.colorId === color._id ||
              v.colorId.trim().toLowerCase() === color.name.trim().toLowerCase()) &&
            v.size.trim().toLowerCase() === s.name.trim().toLowerCase()
        );
        if (!exists && s.name.trim()) {
          next.push({
            colorId: colorKey,
            size: s.name,
            sku: `${prefix}-${color.name.slice(0, 3).toUpperCase()}-${s.name.toUpperCase()}`,
            stock: 0,
            priceOverride: null,
          });
        }
      });
      return next;
    });
    markDirty();
  };

  const handleClearAllSizesForColor = (color: IProductColor) => {
    const colorKey = color._id || color.name;
    if (setExcludedVariantKeys) {
      setExcludedVariantKeys((prev) => {
        const next = new Set(prev);
        sizes.forEach((s) => next.add(`${colorKey}_${s.name}`));
        return next;
      });
    }
    setVariants((prev) =>
      prev.filter(
        (v) =>
          !(
            v.colorId === color._id ||
            v.colorId.trim().toLowerCase() === color.name.trim().toLowerCase()
          )
      )
    );
    markDirty();
  };

  const handleIncludeAllVariants = () => {
    const validColors = colors.filter((c) => c.name.trim() !== "");
    const validSizes = sizes.filter((s) => s.name.trim() !== "");
    setVariants((prev) => {
      const next = [...prev];
      const prefix = (formData.styleId || "SKU").toUpperCase().replace(/[^A-Z0-9]/g, "");
      validColors.forEach((c) => {
        validSizes.forEach((s) => {
          const exists = next.some(
            (v) =>
              (v.colorId === c._id ||
                v.colorId.trim().toLowerCase() === c.name.trim().toLowerCase()) &&
              v.size.trim().toLowerCase() === s.name.trim().toLowerCase()
          );
          if (!exists) {
            next.push({
              colorId: c._id || c.name,
              size: s.name,
              sku: `${prefix}-${c.name.slice(0, 3).toUpperCase()}-${s.name.toUpperCase()}`,
              stock: 0,
              priceOverride: null,
            });
          }
        });
      });
      return next;
    });
    markDirty();
  };

  const hasNumericSizes = sizes.some((s) => s.name.trim() && isNumericSize(s.name));
  const hasLetterSizes = sizes.some((s) => s.name.trim() && !isNumericSize(s.name));
  const hasMixedSystems = hasNumericSizes && hasLetterSizes;

  return (
    <div className="w-full">
      <div className="space-y-6">
          {/* 1. Product Colors */}
          <div id="step3-colors-section">
            <SectionCard
              icon={<Palette className="h-4 w-4 text-rose-600" />}
              iconBgClass="bg-rose-50"
              title="Product Colors"
              helperText="Add colorways with images and swatch hex codes. Drag cards to set display order."
              badge={
                <span className="inline-flex items-center rounded-full bg-neutral-100 px-2.5 py-0.5 text-[11px] font-medium text-neutral-700">
                  {colors.length} {colors.length === 1 ? "color" : "colors"}
                </span>
              }
              action={
                <button
                  type="button"
                  onClick={handleAddCustomColor}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[5px] bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Custom Color</span>
                </button>
              }
            >
              <div className="space-y-4">
                {validationError?.section === "colors" && (
                  <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>{validationError.message}</span>
                  </div>
                )}

                {/* Quick Add Presets */}
                <div className="p-3 rounded-[8px] border border-[#E8EAEF] dark:border-zinc-800 bg-slate-50/60 dark:bg-zinc-900/50 space-y-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-zinc-300">
                    <Sparkles className="h-3 w-3 text-indigo-500" />
                    <span>Quick Add Presets</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {COLOR_PRESETS.map((preset) => {
                      const active = colors.some(
                        (c) => c.name.trim().toLowerCase() === preset.name.toLowerCase()
                      );
                      return (
                        <button
                          key={preset.name}
                          type="button"
                          onClick={() => handleToggleColorPreset(preset)}
                          className={`inline-flex items-center gap-1.5 h-7 rounded-[5px] border px-2.5 text-[11px] font-medium transition-colors ${
                            active
                              ? "border-indigo-500 bg-indigo-50/80 text-indigo-700 dark:border-indigo-500/70 dark:bg-indigo-950/40 dark:text-indigo-300"
                              : "border-[#E8EAEF] bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                          }`}
                        >
                          <span
                            className="h-3 w-3 rounded-[3px] border border-black/15 shrink-0"
                            style={{ backgroundColor: preset.hex }}
                          />
                          <span>{preset.name}</span>
                          {active && <Check className="h-3 w-3 stroke-[2.5]" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Color Cards Grid */}
                {colors.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-neutral-200 bg-neutral-50/50 py-10 text-center">
                    <p className="text-xs font-medium text-neutral-600">
                      No colors added yet.
                    </p>
                    <p className="mt-1 text-[11px] text-neutral-400">
                      Pick a preset above or click &ldquo;Add Custom Color&rdquo; to begin.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5 items-start">
                    {colors.map((color, idx) => {
                      const selectedForColor = variants
                        .filter(
                          (v) =>
                            v.colorId === color._id ||
                            v.colorId.trim().toLowerCase() === color.name.trim().toLowerCase()
                        )
                        .map((v) => v.size);

                      const otherColorNames = colors
                        .filter((_, i) => i !== idx)
                        .map((c) => c.name.trim())
                        .filter(Boolean);

                      return (
                        <ColorCard
                          key={`color-${idx}`}
                          color={color}
                          index={idx}
                          isPrimary={idx === 0}
                          basePrice={effectiveBasePrice}
                          duplicateName={duplicateColorNames.has(
                            color.name.trim().toLowerCase()
                          )}
                          sameImageColorName={sameImageMap.get(idx) || null}
                          otherColorNames={otherColorNames}
                          isDragging={dragColorIdx === idx}
                          availableSizes={sizes}
                          selectedSizeNames={selectedForColor}
                          onToggleSize={(szName) => handleToggleVariant(color, szName)}
                          onSelectAllSizes={() => handleSelectAllSizesForColor(color)}
                          onClearAllSizes={() => handleClearAllSizesForColor(color)}
                          onUpdate={(field, val) => handleUpdateColor(idx, field, val)}
                          onImageFileUpload={(file) => handleColorImageUpload(idx, file)}
                          onRemove={() => handleRemoveColor(idx)}
                          onMoveKeyboard={(dir) => handleMoveColorKeyboard(idx, dir)}
                          onDragStart={() => setDragColorIdx(idx)}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={() => handleColorDrop(idx)}
                          onSetPrimary={() => handleSetPrimaryColor(idx)}
                        />
                      );
                    })}
                  </div>
                )}
              </div>
            </SectionCard>
          </div>

          {/* 2. Product Sizes */}
          <div id="step3-sizes-section">
            <SectionCard
              icon={<Ruler className="h-4 w-4 text-sky-600" />}
              iconBgClass="bg-sky-50"
              title="Product Sizes"
              helperText="Click any size tile to edit label or price override. Drag or use arrow keys to reorder."
              badge={
                <div className="flex items-center gap-1.5">
                  <span className="inline-flex items-center rounded-full bg-neutral-100 px-2.5 py-0.5 text-[11px] font-medium text-neutral-700">
                    {sizes.length} {sizes.length === 1 ? "size" : "sizes"}
                  </span>
                  {hasMixedSystems && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-medium text-amber-800">
                      <AlertTriangle className="h-3 w-3" />
                      Mixed size systems
                    </span>
                  )}
                </div>
              }
              action={
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSelectAllPresets}
                    className="inline-flex items-center h-9 px-3 rounded-[5px] border border-[#E8EAEF] dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 text-xs font-medium text-slate-700 dark:text-zinc-200 transition-colors"
                  >
                    Select all presets
                  </button>
                  <button
                    type="button"
                    onClick={handleAddCustomSize}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[5px] bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Custom Size</span>
                  </button>
                </div>
              }
            >
              <div className="space-y-4">
                {validationError?.section === "sizes" && (
                  <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>{validationError.message}</span>
                  </div>
                )}

                {/* Preset suggestions */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-neutral-500">
                      <Sparkles className="h-3 w-3 text-amber-500" />
                      <span>
                        Suggested for{" "}
                        <strong className="text-neutral-700">
                          {formData.subCategory || "Apparel"}
                        </strong>
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {sizes.length > 0 && (
                        <>
                          <button
                            type="button"
                            onClick={handleSortSizesAscending}
                            className="inline-flex items-center gap-1 rounded-[5px] border border-neutral-200 bg-white px-2.5 py-1 text-[11px] font-medium text-neutral-700 hover:bg-neutral-50 transition-colors"
                          >
                            <ArrowUpDown className="h-3 w-3" />
                            Sort ascending
                          </button>

                          <div className="relative">
                            <button
                              type="button"
                              onClick={() => setBulkPriceOpen((prev) => !prev)}
                              className="inline-flex items-center gap-1 rounded-[5px] border border-neutral-200 bg-white px-2.5 py-1 text-[11px] font-medium text-neutral-700 hover:bg-neutral-50 transition-colors"
                            >
                              <Tag className="h-3 w-3" />
                              Set price for all
                            </button>
                            {bulkPriceOpen && (
                              <div className="absolute right-0 top-full z-30 mt-1.5 w-56 rounded-xl border border-slate-300 bg-white p-3 shadow-none">
                                <label className="block text-[11px] font-medium text-neutral-700 mb-1">
                                  Price Override for All Sizes (BDT)
                                </label>
                                <div className="flex gap-1.5">
                                  <input
                                    type="number"
                                    min={0}
                                    value={bulkPriceValue}
                                    onChange={(e) => setBulkPriceValue(e.target.value)}
                                    placeholder="Empty = Default"
                                    className="w-full rounded-lg border border-neutral-200 px-2.5 py-1 text-xs focus:border-neutral-900 focus:outline-none"
                                  />
                                  <button
                                    type="button"
                                    onClick={handleApplyBulkSizePrice}
                                    className="rounded-lg bg-neutral-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-neutral-800"
                                  >
                                    Apply
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={handleClearAllSizes}
                            className="rounded-[5px] border border-rose-200 bg-rose-50/60 px-2.5 py-1 text-[11px] font-medium text-rose-600 hover:bg-rose-50 transition-colors"
                          >
                            Clear all
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="p-3 rounded-[8px] border border-[#E8EAEF] dark:border-zinc-800 bg-slate-50/60 dark:bg-zinc-900/50 flex flex-wrap gap-1.5">
                    {sizePresets.map((preset) => {
                      const active = sizes.some(
                        (s) => s.name.trim().toLowerCase() === preset.toLowerCase()
                      );
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => handleToggleSizePreset(preset)}
                          className={`inline-flex items-center gap-1 h-7 rounded-[5px] border px-2.5 text-[11px] font-medium transition-colors ${
                            active
                              ? "border-indigo-500 bg-indigo-50/80 text-indigo-700 dark:border-indigo-500/70 dark:bg-indigo-950/40 dark:text-indigo-300"
                              : "border-[#E8EAEF] bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                          }`}
                        >
                          <span>{preset}</span>
                          {active && <Check className="h-3 w-3 stroke-[2.5]" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Active Size Tiles */}
                {sizes.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-neutral-200 bg-neutral-50/50 py-8 text-center">
                    <p className="text-xs font-medium text-neutral-600">
                      No sizes selected yet.
                    </p>
                    <p className="mt-1 text-[11px] text-neutral-400">
                      Toggle preset sizes above or click &ldquo;Add Custom Size&rdquo;.
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2.5 pt-1 pb-2">
                    {sizes.map((size, idx) => (
                      <SizeTile
                        key={`size-${idx}`}
                        size={size}
                        index={idx}
                        basePrice={effectiveBasePrice}
                        duplicateLabel={duplicateSizeLabels.has(
                          size.name.trim().toLowerCase()
                        )}
                        isDragging={dragSizeIdx === idx}
                        onUpdate={handleUpdateSize}
                        onRemove={handleRemoveSize}
                        onMoveKeyboard={handleMoveSizeKeyboard}
                        onDragStart={(i) => setDragSizeIdx(i)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={handleSizeDrop}
                      />
                    ))}
                  </div>
                )}
              </div>
            </SectionCard>
          </div>

          {/* 3. Variant Matrix */}
          <VariantMatrix
            colors={colors}
            sizes={sizes}
            variants={variants}
            basePrice={effectiveBasePrice}
            onToggleVariant={handleToggleVariant}
            onIncludeAll={handleIncludeAllVariants}
          />
      </div>

      {/* Undo Toast */}
      {undoState && (
        <div className="fixed bottom-20 right-6 z-50 flex items-center gap-3 rounded-xl border border-neutral-800 bg-neutral-900 px-4 py-2.5 text-xs font-medium text-white shadow-none">
          <span>
            Removed{" "}
            {undoState.type === "color"
              ? undoState.item.name || "color"
              : undoState.item.name || "size"}
          </span>
          <button
            type="button"
            onClick={handleUndo}
            className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2 py-1 text-xs font-semibold text-white hover:bg-white/25"
          >
            <Undo2 className="h-3 w-3" />
            Undo
          </button>
          <button
            type="button"
            onClick={() => setUndoState(null)}
            className="text-neutral-400 hover:text-white"
            aria-label="Dismiss"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
