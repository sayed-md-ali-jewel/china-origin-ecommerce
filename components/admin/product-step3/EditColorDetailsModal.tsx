"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { ImageOff, ImagePlus, Link2, Trash2, Upload } from "lucide-react";
import { IProductColor, IProductSize } from "@/types";
import { AccessibleModal } from "./AccessibleModal";

interface EditColorDetailsModalProps {
  open: boolean;
  focusUrlOnOpen?: boolean;
  color: IProductColor;
  basePrice: number;
  availableSizes: IProductSize[];
  selectedSizeNames: string[];
  returnFocusRef?: React.RefObject<HTMLElement | null>;
  onClose: () => void;
  onUpdate: (field: keyof IProductColor, val: any) => void;
  onImageFileUpload: (file: File) => void;
  onToggleSize?: (sizeName: string) => void;
}

export function EditColorDetailsModal({
  open,
  focusUrlOnOpen = false,
  color,
  basePrice,
  availableSizes,
  selectedSizeNames,
  returnFocusRef,
  onClose,
  onUpdate,
  onImageFileUpload,
  onToggleSize,
}: EditColorDetailsModalProps) {
  const titleId = useId();
  const urlInputRef = useRef<HTMLInputElement | null>(null);

  const initialImageUrl = color.images?.[0] || "";
  const initialPrice =
    color.priceOverride !== null &&
    color.priceOverride !== undefined &&
    !Number.isNaN(Number(color.priceOverride))
      ? String(color.priceOverride)
      : "";

  const [draftImageUrl, setDraftImageUrl] = useState(initialImageUrl);
  const [draftPrice, setDraftPrice] = useState(initialPrice);
  const [draftSizes, setDraftSizes] = useState<string[]>(selectedSizeNames);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [previewError, setPreviewError] = useState(false);

  // Sync draft when modal opens
  useEffect(() => {
    if (!open) return;
    setDraftImageUrl(color.images?.[0] || "");
    setDraftPrice(
      color.priceOverride !== null &&
        color.priceOverride !== undefined &&
        !Number.isNaN(Number(color.priceOverride))
        ? String(color.priceOverride)
        : ""
    );
    setDraftSizes(selectedSizeNames);
    setConfirmDiscard(false);
    setPreviewError(false);

    if (focusUrlOnOpen) {
      requestAnimationFrame(() => {
        urlInputRef.current?.focus();
      });
    }
  }, [open]);

  // Keep draftImageUrl synced if an async file upload completes while modal is open
  useEffect(() => {
    if (!open) return;
    const nextUrl = color.images?.[0] || "";
    if (nextUrl && nextUrl !== initialImageUrl) {
      setDraftImageUrl(nextUrl);
      setPreviewError(false);
    }
  }, [color.images, open, initialImageUrl]);

  const hasChanges = useMemo(() => {
    if (draftImageUrl.trim() !== initialImageUrl.trim()) return true;
    if (draftPrice.trim() !== initialPrice.trim()) return true;

    const origSet = new Set(selectedSizeNames.map((s) => s.trim().toLowerCase()));
    const draftSet = new Set(draftSizes.map((s) => s.trim().toLowerCase()));
    if (origSet.size !== draftSet.size) return true;
    return Array.from(origSet).some((s) => !draftSet.has(s));
  }, [draftImageUrl, initialImageUrl, draftPrice, initialPrice, draftSizes, selectedSizeNames]);

  const handleRequestClose = () => {
    if (hasChanges && !confirmDiscard) {
      setConfirmDiscard(true);
      return;
    }
    setConfirmDiscard(false);
    onClose();
  };

  const handleToggleDraftSize = (sizeName: string) => {
    const key = sizeName.trim().toLowerCase();
    setDraftSizes((prev) =>
      prev.some((s) => s.trim().toLowerCase() === key)
        ? prev.filter((s) => s.trim().toLowerCase() !== key)
        : [...prev, sizeName]
    );
  };

  const handleSave = () => {
    const cleanUrl = draftImageUrl.trim();
    if (cleanUrl !== initialImageUrl.trim()) {
      onUpdate("images", cleanUrl ? [cleanUrl] : []);
    }

    if (draftPrice.trim() !== initialPrice.trim()) {
      const parsed = draftPrice.trim() === "" ? null : parseFloat(draftPrice);
      onUpdate("priceOverride", Number.isNaN(parsed as number) ? null : parsed);
    }

    if (onToggleSize) {
      const origSet = new Set(selectedSizeNames.map((s) => s.trim().toLowerCase()));
      const draftSet = new Set(draftSizes.map((s) => s.trim().toLowerCase()));

      availableSizes.forEach((sz) => {
        const key = sz.name.trim().toLowerCase();
        if (origSet.has(key) !== draftSet.has(key)) {
          onToggleSize(sz.name);
        }
      });
    }

    setConfirmDiscard(false);
    onClose();
  };

  return (
    <AccessibleModal
      open={open}
      titleId={titleId}
      title={`${color.name || "Color"} details`}
      headerLeft={
        <span
          className="w-4 h-4 rounded-full shadow-[inset_0_0_0_1px_rgba(0,0,0,0.18)] shrink-0"
          style={{ backgroundColor: color.hex || "#111111" }}
        />
      }
      onRequestClose={handleRequestClose}
      returnFocusRef={returnFocusRef}
      footer={
        confirmDiscard ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-medium text-amber-700 dark:text-amber-300">
              Discard changes?
            </span>
            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={() => setConfirmDiscard(false)}
                className="h-9 px-3.5 rounded-[8px] border border-[#E8EAEF] dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-medium text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                Keep editing
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmDiscard(false);
                  onClose();
                }}
                className="h-9 px-4 rounded-[8px] bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                Discard
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setConfirmDiscard(false);
                onClose();
              }}
              className="h-9 px-3.5 rounded-[8px] border border-[#E8EAEF] dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-medium text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="h-9 px-4 rounded-[8px] bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              Save changes
            </button>
          </div>
        )
      }
    >
      <div className="space-y-4">
        {/* Flat Media Card */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-3.5 rounded-[10px] border border-[#E8EAEF] dark:border-zinc-800 bg-slate-50/60 dark:bg-zinc-800/30">
          <div className="w-[72px] h-[72px] rounded-[8px] border border-[#E8EAEF] dark:border-zinc-700 bg-white dark:bg-zinc-900 overflow-hidden flex items-center justify-center shrink-0">
            {draftImageUrl && !previewError ? (
              <img
                src={draftImageUrl}
                alt={color.name || "Color preview"}
                onError={() => setPreviewError(true)}
                className="w-full h-full object-cover"
              />
            ) : previewError ? (
              <ImageOff className="w-5 h-5 text-slate-400" />
            ) : (
              <ImagePlus className="w-5 h-5 text-slate-400" />
            )}
          </div>

          <div className="flex-1 min-w-0 space-y-2">
            <div>
              <div className="text-xs font-semibold text-slate-800 dark:text-zinc-100">
                Variant Image
              </div>
              <div className="text-[11px] text-slate-500 dark:text-zinc-400">
                Upload a photo or paste an image URL below
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <label className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[6px] border border-[#E8EAEF] dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-medium text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800 cursor-pointer transition-colors focus-within:ring-2 focus-within:ring-indigo-500">
                <Upload className="w-3.5 h-3.5 text-slate-500" />
                <span>Replace</span>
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
                onClick={() => urlInputRef.current?.focus()}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[6px] border border-[#E8EAEF] dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-medium text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                <Link2 className="w-3.5 h-3.5 text-slate-500" />
                <span>Edit URL</span>
              </button>

              {draftImageUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setDraftImageUrl("");
                    setPreviewError(false);
                  }}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[6px] border border-[#E8EAEF] dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Outlined Notched-Label Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <div className="group relative rounded-[6px] border border-[#E8EAEF] dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 transition-colors">
            <label
              htmlFor="edit-color-image-url"
              className="absolute -top-2 left-3 px-1 bg-white dark:bg-zinc-900 !text-[11px] font-medium !text-slate-500 dark:!text-zinc-400 group-focus-within:!text-indigo-600 dark:group-focus-within:!text-indigo-400 leading-none z-10"
            >
              Color image URL
            </label>
            <input
              ref={urlInputRef}
              id="edit-color-image-url"
              type="url"
              value={draftImageUrl}
              onChange={(e) => {
                setDraftImageUrl(e.target.value);
                setPreviewError(false);
              }}
              placeholder="https://..."
              className="!border-0 !bg-transparent !ring-0 !shadow-none w-full h-10 px-3 text-sm text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          <div className="group relative rounded-[6px] border border-[#E8EAEF] dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 transition-colors">
            <label
              htmlFor="edit-color-price-override"
              className="absolute -top-2 left-3 px-1 bg-white dark:bg-zinc-900 !text-[11px] font-medium !text-slate-500 dark:!text-zinc-400 group-focus-within:!text-indigo-600 dark:group-focus-within:!text-indigo-400 leading-none z-10"
            >
              Price override (BDT ৳)
            </label>
            <input
              id="edit-color-price-override"
              type="number"
              min={0}
              step="any"
              value={draftPrice}
              onChange={(e) => setDraftPrice(e.target.value)}
              placeholder={`Default (৳${basePrice})`}
              className="!border-0 !bg-transparent !ring-0 !shadow-none w-full h-10 px-3 text-sm text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 focus:outline-none"
            />
          </div>
        </div>

        {/* Size Chips Container */}
        {availableSizes.length > 0 && onToggleSize && (
          <div className="p-3.5 rounded-[10px] border border-[#E8EAEF] dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700 dark:text-zinc-200">
                Available sizes{" "}
                <span className="font-normal text-slate-500 dark:text-zinc-400">
                  ({draftSizes.length}/{availableSizes.length})
                </span>
              </span>
              {draftSizes.length > 0 && (
                <button
                  type="button"
                  onClick={() => setDraftSizes([])}
                  className="text-xs font-medium text-slate-500 hover:text-rose-600 rounded-[6px] px-1.5 py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                >
                  Clear
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {availableSizes.map((sz) => {
                const isSelected = draftSizes.some(
                  (name) => name.trim().toLowerCase() === sz.name.trim().toLowerCase()
                );
                return (
                  <button
                    key={sz.name}
                    type="button"
                    onClick={() => handleToggleDraftSize(sz.name)}
                    aria-pressed={isSelected}
                    className={`h-7 px-2.5 rounded-[6px] border text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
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
        )}
      </div>
    </AccessibleModal>
  );
}
