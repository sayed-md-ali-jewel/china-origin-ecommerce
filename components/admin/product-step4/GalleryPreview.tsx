"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  AlertTriangle,
  Eye,
  Image as ImageIcon,
  Video,
} from "lucide-react";
import { IProductColor, IProductMedia, IProductVariant } from "@/types";

interface GalleryPreviewProps {
  title: string;
  basePrice: number;
  colors: IProductColor[];
  variants: IProductVariant[];
  mediaList: IProductMedia[];
}

export function GalleryPreview({
  title,
  basePrice,
  colors,
  variants,
  mediaList,
}: GalleryPreviewProps) {
  const coverIndex = Math.max(
    0,
    mediaList.findIndex((m) => m.isCover)
  );
  const [activeIdx, setActiveIdx] = useState(coverIndex);

  useEffect(() => {
    setActiveIdx(coverIndex);
  }, [coverIndex, mediaList.length]);

  const activeMedia = mediaList[activeIdx] || mediaList[0];
  const stockedCount = variants.filter((v) => (v.stock || 0) > 0).length;
  const hasCover = mediaList.some((m) => m.isCover);

  const colorsWithMediaCount = colors.filter((c) => {
    const cid = c._id || c.name;
    const hasGalleryImg = mediaList.some(
      (m) => m.colorId === cid || m.colorId === c.name
    );
    const hasSwatchImg = Boolean(c.images?.[0]);
    return hasGalleryImg || hasSwatchImg;
  }).length;

  return (
    <div className="lg:sticky lg:top-6 space-y-4">
      <div className="rounded-2xl border border-neutral-200/90 bg-white shadow-xs overflow-hidden dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center justify-between border-b border-neutral-100 bg-neutral-50/70 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-800/40">
          <div className="flex items-center gap-2">
            <Eye className="h-4 w-4 text-indigo-600" />
            <span className="text-xs font-semibold text-neutral-800 dark:text-zinc-100">
              Customer Gallery Preview
            </span>
          </div>
          <span className="text-[11px] font-medium text-neutral-400">
            {mediaList.length} {mediaList.length === 1 ? "item" : "items"}
          </span>
        </div>

        <div className="p-4 space-y-3">
          {/* Main Preview */}
          <div className="relative aspect-[4/4.2] w-full overflow-hidden rounded-xl border border-neutral-200/80 bg-neutral-100 flex items-center justify-center dark:border-zinc-800 dark:bg-zinc-950">
            {activeMedia?.type === "image" && activeMedia.url ? (
              <img
                src={activeMedia.url}
                alt={title || "Product preview"}
                className="h-full w-full object-cover"
              />
            ) : activeMedia?.type === "video" ? (
              <div className="flex flex-col items-center gap-1.5 text-neutral-400">
                <Video className="h-8 w-8" />
                <span className="text-xs font-medium">Video Preview</span>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-1.5 text-neutral-400">
                <ImageIcon className="h-8 w-8 stroke-[1.5]" />
                <span className="text-xs">Upload or add media</span>
              </div>
            )}
          </div>

          {/* Thumbnail Strip */}
          {mediaList.length > 0 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {mediaList.map((m, idx) => (
                <button
                  key={m._id || idx}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  className={`relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border transition-all ${
                    idx === activeIdx
                      ? "border-indigo-600 ring-2 ring-indigo-500/30"
                      : "border-neutral-200 opacity-70 hover:opacity-100 dark:border-zinc-700"
                  }`}
                >
                  {m.type === "image" && m.url ? (
                    <img
                      src={m.url}
                      alt={`Thumb ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-neutral-100 dark:bg-zinc-800">
                      <Video className="h-4 w-4 text-neutral-400" />
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between pt-1">
            <span className="text-xs font-semibold text-neutral-900 dark:text-zinc-100 truncate">
              {title || "Untitled Style"}
            </span>
            <span className="text-xs font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
              ৳{Number(basePrice || 0).toLocaleString()}
            </span>
          </div>
        </div>

        {/* Readiness Checklist */}
        <div className="border-t border-neutral-100 bg-neutral-50/70 px-4 py-3 space-y-2 dark:border-zinc-800 dark:bg-zinc-800/30">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
            Launch Checklist
          </p>

          <div className="space-y-1.5 text-xs">
            <div className="flex items-center gap-2">
              {stockedCount === variants.length && variants.length > 0 ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5 text-amber-500 shrink-0" />
              )}
              <span className="text-neutral-700 dark:text-zinc-300">
                Stock set for{" "}
                <strong className="text-neutral-900 dark:text-zinc-100 tabular-nums">
                  {stockedCount}/{variants.length}
                </strong>{" "}
                SKUs
              </span>
            </div>

            <div className="flex items-center gap-2">
              {hasCover ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5 text-red-500 shrink-0" />
              )}
              <span className="text-neutral-700 dark:text-zinc-300">
                {hasCover ? "Cover image selected" : "No cover image selected"}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {colors.length > 0 && colorsWithMediaCount === colors.length ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5 text-amber-500 shrink-0" />
              )}
              <span className="text-neutral-700 dark:text-zinc-300">
                All colors have images{" "}
                <strong className="text-neutral-900 dark:text-zinc-100 tabular-nums">
                  {colorsWithMediaCount}/{colors.length}
                </strong>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
