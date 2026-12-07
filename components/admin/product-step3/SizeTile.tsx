"use client";

import React, { useEffect, useRef, useState } from "react";
import { GripVertical, X, Check } from "lucide-react";
import { IProductSize } from "@/types";

interface SizeTileProps {
  size: IProductSize;
  index: number;
  basePrice: number;
  duplicateLabel: boolean;
  isDragging: boolean;
  onUpdate: (index: number, field: keyof IProductSize, value: string | number | null) => void;
  onRemove: (index: number) => void;
  onMoveKeyboard: (index: number, direction: -1 | 1) => void;
  onDragStart: (index: number) => void;
  onDragOver: (e: React.DragEvent, index: number) => void;
  onDrop: (index: number) => void;
}

export default function SizeTile({
  size,
  index,
  basePrice,
  duplicateLabel,
  isDragging,
  onUpdate,
  onRemove,
  onMoveKeyboard,
  onDragStart,
  onDragOver,
  onDrop,
}: SizeTileProps) {
  const [open, setOpen] = useState(false);
  const [draftName, setDraftName] = useState(size.name);
  const [draftPrice, setDraftPrice] = useState(
    size.priceOverride !== null && size.priceOverride !== undefined
      ? String(size.priceOverride)
      : ""
  );
  const containerRef = useRef<HTMLDivElement>(null);
  const labelInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraftName(size.name);
    setDraftPrice(
      size.priceOverride !== null && size.priceOverride !== undefined
        ? String(size.priceOverride)
        : ""
    );
  }, [size.name, size.priceOverride]);

  useEffect(() => {
    if (!open) return;
    setTimeout(() => labelInputRef.current?.focus(), 20);
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [open]);

  const commitEdits = () => {
    const trimmed = draftName.trim();
    if (trimmed !== size.name) {
      onUpdate(index, "name", trimmed);
    }
    const parsed = draftPrice.trim() === "" ? null : Number(draftPrice);
    if (parsed === null || (!Number.isNaN(parsed) && parsed >= 0)) {
      if (parsed !== (size.priceOverride ?? null)) {
        onUpdate(index, "priceOverride", parsed);
      }
    }
    setOpen(false);
  };

  const hasOverride = size.priceOverride !== null && size.priceOverride !== undefined;
  const diff = hasOverride && basePrice > 0 ? (size.priceOverride as number) - basePrice : null;

  return (
    <div
      ref={containerRef}
      draggable
      onDragStart={() => onDragStart(index)}
      onDragOver={(e) => onDragOver(e, index)}
      onDrop={() => onDrop(index)}
      onKeyDown={(e) => {
        if (open) return;
        if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
          e.preventDefault();
          onMoveKeyboard(index, -1);
        } else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
          e.preventDefault();
          onMoveKeyboard(index, 1);
        }
      }}
      tabIndex={0}
      className={`group relative inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-2 transition-all select-none focus:outline-none focus:ring-2 focus:ring-neutral-900/15 ${
        isDragging
          ? "opacity-40 border-dashed border-neutral-400 bg-neutral-50"
          : duplicateLabel
          ? "border-red-300 bg-red-50/70 text-red-900"
          : open
          ? "border-neutral-900 bg-white shadow-sm ring-2 ring-neutral-900/10"
          : "border-neutral-200 bg-white hover:border-neutral-300 hover:shadow-xs"
      }`}
    >
      <span
        className="cursor-grab text-neutral-300 hover:text-neutral-500 active:cursor-grabbing"
        title="Drag or use arrow keys to reorder"
      >
        <GripVertical className="h-3.5 w-3.5" />
      </span>

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-2 text-left"
        title="Click to edit size label or price override"
      >
        <span className="text-xs font-semibold text-neutral-900 min-w-[1.25rem] text-center">
          {size.name || "Untitled"}
        </span>

        {hasOverride && (
          <span className="inline-flex items-center rounded-md bg-amber-50 border border-amber-200/80 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
            ৳{Number(size.priceOverride).toLocaleString()}
            {diff !== null && diff !== 0 && (
              <span className="ml-1 text-amber-600">
                ({diff > 0 ? `+৳${diff}` : `-৳${Math.abs(diff)}`})
              </span>
            )}
          </span>
        )}
      </button>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onRemove(index);
        }}
        className="ml-0.5 rounded-md p-0.5 text-neutral-400 opacity-70 transition-colors hover:bg-red-50 hover:text-red-600 group-hover:opacity-100"
        title={`Remove size ${size.name || ""}`}
      >
        <X className="h-3.5 w-3.5" />
      </button>

      {duplicateLabel && (
        <span className="absolute -bottom-4 left-1 text-[10px] font-medium text-red-600 whitespace-nowrap">
          Duplicate size
        </span>
      )}

      {open && (
        <div className="absolute left-0 top-full z-40 mt-2 w-60 rounded-xl border border-slate-300 bg-white p-3 shadow-none">
          <div className="space-y-2.5">
            <div>
              <label className="block text-[11px] font-medium text-neutral-600 mb-1">
                Size Label
              </label>
              <input
                ref={labelInputRef}
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    commitEdits();
                  }
                }}
                placeholder="e.g. M, 32, XL"
                className="w-full rounded-lg border border-neutral-200 px-2.5 py-1.5 text-xs font-medium text-neutral-900 focus:border-neutral-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-neutral-600 mb-1">
                Price Override (BDT)
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-neutral-400">
                  ৳
                </span>
                <input
                  type="number"
                  min={0}
                  value={draftPrice}
                  onChange={(e) => setDraftPrice(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      commitEdits();
                    }
                  }}
                  placeholder={basePrice > 0 ? `Default (${basePrice})` : "Default"}
                  className="w-full rounded-lg border border-neutral-200 pl-6 pr-2.5 py-1.5 text-xs text-neutral-900 focus:border-neutral-900 focus:outline-none"
                />
              </div>
              <p className="mt-1 text-[10px] text-neutral-400">
                Leave empty to use base/color price.
              </p>
            </div>

            <div className="flex items-center justify-between pt-1 border-t border-neutral-100">
              {hasOverride ? (
                <button
                  type="button"
                  onClick={() => {
                    setDraftPrice("");
                    onUpdate(index, "priceOverride", null);
                  }}
                  className="text-[11px] font-medium text-neutral-500 hover:text-neutral-800"
                >
                  Reset price
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={commitEdits}
                className="inline-flex items-center gap-1 rounded-lg bg-neutral-900 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-neutral-800"
              >
                <Check className="h-3 w-3" />
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
