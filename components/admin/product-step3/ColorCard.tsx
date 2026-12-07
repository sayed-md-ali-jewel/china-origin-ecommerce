"use client";

import React, { useEffect, useRef, useState } from "react";
import { IProductColor, IProductSize } from "@/types";
import {
  GripVertical,
  Upload,
  Link2,
  Trash2,
  ImagePlus,
  ImageOff,
  AlertTriangle,
  Pencil,
  Star,
  X,
} from "lucide-react";
import { ColorPickerModal } from "./ColorPickerModal";
import { EditColorDetailsModal } from "./EditColorDetailsModal";

interface ColorCardProps {
  color: IProductColor;
  index: number;
  isPrimary: boolean;
  basePrice: number;
  duplicateName: boolean;
  sameImageColorName?: string | null;
  otherColorNames?: string[];
  onUpdate: (field: keyof IProductColor, val: any) => void;
  onImageFileUpload: (file: File) => void;
  onRemove: () => void;
  onMoveKeyboard: (direction: "up" | "down") => void;
  onDragStart: () => void;
  onDragOver: (e: React.DragEvent) => void;
  onDrop: () => void;
  isDragging?: boolean;
  autoFocusUpload?: boolean;
  availableSizes?: IProductSize[];
  selectedSizeNames?: string[];
  onToggleSize?: (sizeName: string) => void;
  onSelectAllSizes?: () => void;
  onClearAllSizes?: () => void;
  onSetPrimary?: () => void;
}

export function ColorCard({
  color,
  index,
  isPrimary,
  basePrice,
  duplicateName,
  sameImageColorName,
  otherColorNames = [],
  onUpdate,
  onImageFileUpload,
  onRemove,
  onMoveKeyboard,
  onDragStart,
  onDragOver,
  onDrop,
  isDragging,
  availableSizes = [],
  selectedSizeNames = [],
  onToggleSize,
  onClearAllSizes,
  onSetPrimary,
}: ColorCardProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [focusUrlOnOpen, setFocusUrlOnOpen] = useState(false);
  const [isDragOverImg, setIsDragOverImg] = useState(false);
  const [imgError, setImgError] = useState(false);

  const swatchTriggerRef = useRef<HTMLButtonElement | null>(null);
  const editDetailsTriggerRef = useRef<HTMLButtonElement | null>(null);

  const imageUrl = color.images?.[0] || "";

  useEffect(() => {
    setImgError(false);
  }, [imageUrl]);

  return (
    <>
      <div
        draggable
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDrop={onDrop}
        className={`rounded-[12px] border bg-white dark:bg-zinc-900 overflow-hidden transition-colors ${
          isDragging
            ? "border-indigo-500 opacity-75"
            : duplicateName
              ? "border-rose-400 dark:border-rose-700"
              : "border-[#E8EAEF] dark:border-zinc-800 hover:border-indigo-300 dark:hover:border-indigo-700"
        }`}
      >
        {/* Compact Single-Block Body: 70x70 Image on Left + Name/Actions & Sizes on Right */}
        <div className="px-3.5 py-3 flex items-start gap-3">
          {/* 70x70 Thumbnail */}
          <div className="relative shrink-0">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDragOverImg(true);
              }}
              onDragLeave={() => setIsDragOverImg(false)}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDragOverImg(false);
                const f = e.dataTransfer.files?.[0];
                if (f) onImageFileUpload(f);
              }}
              className={`group relative w-[70px] h-[70px] rounded-[6px] border overflow-hidden flex items-center justify-center transition-colors ${
                isDragOverImg
                  ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-950/30"
                  : "border-[#E8EAEF] dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800/60"
              }`}
            >
              {imageUrl && !imgError ? (
                <img
                  src={imageUrl}
                  alt={color.name || "Color swatch"}
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : imgError ? (
                <div
                  title="Image failed to load"
                  className="w-full h-full flex items-center justify-center text-slate-400 dark:text-zinc-500"
                >
                  <ImageOff className="w-5 h-5" />
                </div>
              ) : (
                <label
                  title="Upload image"
                  aria-label="Upload image"
                  className="w-full h-full flex items-center justify-center cursor-pointer text-slate-400 hover:text-indigo-600 transition-colors"
                >
                  <ImagePlus className="w-5 h-5" />
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) onImageFileUpload(f);
                    }}
                  />
                </label>
              )}

              {/* Hover/Focus Overlay for Pointer Devices */}
              {imageUrl && (
                <div className="hidden [@media(hover:hover)]:flex absolute inset-0 bg-slate-950/65 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity items-center justify-center gap-1 p-1">
                  <label
                    title="Replace image"
                    aria-label="Replace image"
                    className="w-5 h-5 rounded-[4px] bg-white/95 text-slate-900 hover:bg-white inline-flex items-center justify-center cursor-pointer focus-within:ring-2 focus-within:ring-indigo-500"
                  >
                    <Upload className="w-2.5 h-2.5" />
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) onImageFileUpload(f);
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    title="Edit image URL"
                    aria-label="Edit image URL"
                    onClick={() => {
                      setFocusUrlOnOpen(true);
                      setEditModalOpen(true);
                    }}
                    className="w-5 h-5 rounded-[4px] bg-white/95 text-slate-900 hover:bg-white inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                  >
                    <Link2 className="w-2.5 h-2.5" />
                  </button>
                  <button
                    type="button"
                    title="Remove image"
                    aria-label="Remove image"
                    onClick={() => onUpdate("images", [])}
                    className="w-5 h-5 rounded-[4px] bg-rose-600 text-white hover:bg-rose-700 inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                  >
                    <Trash2 className="w-2.5 h-2.5" />
                  </button>
                </div>
              )}

              {/* Touch Device Corner Edit Icon */}
              <button
                type="button"
                title="Edit image"
                aria-label="Edit image"
                onClick={() => {
                  setFocusUrlOnOpen(false);
                  setEditModalOpen(true);
                }}
                className="flex [@media(hover:hover)]:hidden absolute bottom-1 right-1 w-4 h-4 rounded-[4px] bg-slate-900/75 text-white items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                <Pencil className="w-2.5 h-2.5" />
              </button>
            </div>

            {/* 18px Amber Duplicate-Image Warning Badge */}
            {sameImageColorName && (
              <span
                title={`Same image as ${sameImageColorName}`}
                aria-label={`Same image as ${sameImageColorName}`}
                className="absolute -top-1.5 -right-1.5 w-[18px] h-[18px] rounded-full bg-amber-50 dark:bg-zinc-900 border border-amber-400 text-amber-600 dark:text-amber-400 flex items-center justify-center z-10"
              >
                <AlertTriangle className="w-2.5 h-2.5" />
              </span>
            )}
          </div>

          {/* Right Column: Top Row (Swatch + Bold Name + Primary/Edit/Delete/Drag) + Sizes Below */}
          <div className="min-w-0 flex-1 space-y-2">
            {/* Top Row */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <button
                  ref={swatchTriggerRef}
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  aria-label={`Change color, currently ${color.name || "unset"}`}
                  title={`Change color (${color.name || "unset"})`}
                  className="w-6 h-6 rounded-[6px] shadow-[inset_0_0_0_1px_rgba(0,0,0,0.18)] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.22)] hover:ring-2 hover:ring-indigo-500/40 transition-shadow shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                  style={{ backgroundColor: color.hex || "#111111" }}
                />

                <input
                  type="text"
                  value={color.name}
                  onChange={(e) => onUpdate("name", e.target.value)}
                  placeholder="Color Name"
                  aria-label={`Color ${index + 1} name`}
                  className="!border-0 !bg-transparent !ring-0 !shadow-none !px-1 !h-6 !text-[12px] !font-bold text-slate-900 dark:text-zinc-100 focus:!bg-slate-50 dark:focus:!bg-zinc-800 rounded-[5px] min-w-[50px] w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                />
              </div>

              {/* Right Actions: Primary Star, Edit, Delete, Drag */}
              <div className="flex items-center gap-0.5 shrink-0">
                {isPrimary ? (
                  <span
                    title="Primary color"
                    aria-label="Primary color"
                    className="w-7 h-7 rounded-[6px] inline-flex items-center justify-center text-amber-500"
                  >
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                  </span>
                ) : (
                  onSetPrimary && (
                    <button
                      type="button"
                      onClick={onSetPrimary}
                      title="Set as primary color"
                      aria-label={`Set ${color.name || "color"} as primary`}
                      className="w-7 h-7 rounded-[6px] text-slate-400 hover:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-950/30 inline-flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                    >
                      <Star className="w-3.5 h-3.5" />
                    </button>
                  )
                )}

                <button
                  ref={editDetailsTriggerRef}
                  type="button"
                  title="Edit details"
                  aria-label={`Edit ${color.name || "color"} details`}
                  onClick={() => {
                    setFocusUrlOnOpen(false);
                    setEditModalOpen(true);
                  }}
                  className="w-7 h-7 rounded-[6px] text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 inline-flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={onRemove}
                  title="Remove color"
                  aria-label={`Remove ${color.name || "color"}`}
                  className="w-7 h-7 rounded-[6px] text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 inline-flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onKeyDown={(e) => {
                    if (e.key === "ArrowUp") {
                      e.preventDefault();
                      onMoveKeyboard("up");
                    } else if (e.key === "ArrowDown") {
                      e.preventDefault();
                      onMoveKeyboard("down");
                    }
                  }}
                  title="Drag or use Up/Down arrows to reorder"
                  aria-label={`Reorder ${color.name || "color"}`}
                  className="w-6 h-7 rounded-[6px] text-slate-300 hover:text-slate-600 dark:text-zinc-600 dark:hover:text-zinc-300 inline-flex items-center justify-center cursor-grab shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                >
                  <GripVertical className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {duplicateName && (
              <p className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                Duplicate color name — please rename
              </p>
            )}

            {/* Sizes Row Directly Under Color Name */}
            {availableSizes.length > 0 && onToggleSize ? (
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-[11px]">
                  <span className="font-medium text-slate-500 dark:text-zinc-400">
                    Sizes{" "}
                    <span className="font-semibold text-slate-800 dark:text-zinc-200">
                      {selectedSizeNames.length}/{availableSizes.length}
                    </span>
                  </span>
                  {onClearAllSizes && selectedSizeNames.length > 0 && (
                    <button
                      type="button"
                      onClick={onClearAllSizes}
                      title="Clear all sizes"
                      aria-label="Clear all sizes"
                      className="w-4 h-4 rounded-[4px] border border-[#E8EAEF] dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-400 hover:text-rose-600 hover:border-rose-200 dark:text-zinc-400 dark:hover:text-rose-400 inline-flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                    >
                      <X className="w-2.5 h-2.5" />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-1">
                  {availableSizes.map((sz) => {
                    const isSelected = selectedSizeNames.some(
                      (name) =>
                        name.trim().toLowerCase() ===
                        sz.name.trim().toLowerCase(),
                    );
                    return (
                      <button
                        key={sz.name}
                        type="button"
                        onClick={() => onToggleSize(sz.name)}
                        aria-pressed={isSelected}
                        title={
                          isSelected
                            ? `Disable size ${sz.name} for ${color.name || "this color"}`
                            : `Enable size ${sz.name} for ${color.name || "this color"}`
                        }
                        className={`h-6 px-2 rounded-[5px] border text-[11px] font-semibold inline-flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                          isSelected
                            ? "border-indigo-600 bg-indigo-50/70 text-indigo-700 dark:border-indigo-500 dark:bg-indigo-950/40 dark:text-indigo-300"
                            : "border-[#E8EAEF] bg-white text-slate-400 hover:border-slate-300 hover:text-slate-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-500"
                        }`}
                      >
                        {sz.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="text-[11px] text-slate-500 dark:text-zinc-400">
                Add sizes below to configure availability
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Color Picker Modal (100+ Presets + Custom Color Flow) */}
      <ColorPickerModal
        open={pickerOpen}
        currentName={color.name}
        currentHex={color.hex || "#111111"}
        usedColorNames={otherColorNames}
        returnFocusRef={swatchTriggerRef}
        onClose={() => setPickerOpen(false)}
        onSelectColor={(nextName, nextHex) => {
          onUpdate("name", nextName);
          onUpdate("hex", nextHex);
        }}
      />

      {/* Edit Details Modal */}
      <EditColorDetailsModal
        open={editModalOpen}
        focusUrlOnOpen={focusUrlOnOpen}
        color={color}
        basePrice={basePrice}
        availableSizes={availableSizes}
        selectedSizeNames={selectedSizeNames}
        returnFocusRef={editDetailsTriggerRef}
        onClose={() => {
          setEditModalOpen(false);
          setFocusUrlOnOpen(false);
        }}
        onUpdate={onUpdate}
        onImageFileUpload={onImageFileUpload}
        onToggleSize={onToggleSize}
      />
    </>
  );
}
