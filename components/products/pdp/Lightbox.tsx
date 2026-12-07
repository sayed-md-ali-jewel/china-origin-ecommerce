"use client";

import React, { useEffect, useState } from "react";
import { X, ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from "lucide-react";
import { IProductMedia } from "@/types";

interface LightboxProps {
  open: boolean;
  title: string;
  media: IProductMedia[];
  activeIndex: number;
  onSelectIndex: (index: number) => void;
  onClose: () => void;
}

export function Lightbox({
  open,
  title,
  media,
  activeIndex,
  onSelectIndex,
  onClose,
}: LightboxProps) {
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight")
        onSelectIndex((activeIndex + 1) % media.length);
      if (e.key === "ArrowLeft")
        onSelectIndex((activeIndex - 1 + media.length) % media.length);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, activeIndex, media.length, onClose, onSelectIndex]);

  if (!open || media.length === 0) return null;
  const current = media[activeIndex] || media[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${title} image gallery`}
      className="fixed inset-0 z-50 flex flex-col bg-black/95 text-white backdrop-blur-sm"
    >
      <div className="flex items-center justify-between px-4 sm:px-8 py-4 border-b border-white/10">
        <div className="text-xs font-medium tracking-wider uppercase text-zinc-300">
          {title} · {activeIndex + 1} / {media.length}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setZoomed((z) => !z)}
            aria-label={zoomed ? "Zoom out" : "Zoom in"}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 transition-colors"
          >
            {zoomed ? (
              <ZoomOut className="h-4 w-4" />
            ) : (
              <ZoomIn className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close gallery"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className="relative flex-1 flex items-center justify-center overflow-auto p-4">
        {media.length > 1 && (
          <button
            type="button"
            onClick={() =>
              onSelectIndex((activeIndex - 1 + media.length) % media.length)
            }
            aria-label="Previous image"
            className="absolute left-4 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}

        <img
          src={current.url}
          alt={`${title} enlarged view`}
          onClick={() => setZoomed((z) => !z)}
          className={`max-h-[80vh] w-auto rounded-lg object-contain transition-transform duration-300 cursor-zoom-in ${
            zoomed ? "scale-150 cursor-zoom-out" : "scale-100"
          }`}
        />

        {media.length > 1 && (
          <button
            type="button"
            onClick={() => onSelectIndex((activeIndex + 1) % media.length)}
            aria-label="Next image"
            className="absolute right-4 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        )}
      </div>
    </div>
  );
}
