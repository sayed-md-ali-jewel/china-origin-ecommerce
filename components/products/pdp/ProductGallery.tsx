"use client";

import React, { useRef, useState } from "react";
import { Expand, Play, ChevronLeft, ChevronRight } from "lucide-react";
import { IProductMedia } from "@/types";

interface ProductGalleryProps {
  title: string;
  media: IProductMedia[];
  activeIndex: number;
  onSelectIndex: (index: number) => void;
  onOpenLightbox: () => void;
  discountBadge?: string | null;
}

const FALLBACK_IMG =
  "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?q=80&w=900";

export function ProductGallery({
  title,
  media,
  activeIndex,
  onSelectIndex,
  onOpenLightbox,
  discountBadge,
}: ProductGalleryProps) {
  const imageContainerRef = useRef<HTMLDivElement>(null);
  const [isZoomed, setIsZoomed] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});

  const safeMedia =
    media.length > 0
      ? media
      : [
          {
            _id: "fallback",
            type: "image" as const,
            url: FALLBACK_IMG,
            provider: "upload" as const,
            order: 0,
          },
        ];

  const current = safeMedia[activeIndex] || safeMedia[0];
  const currentUrl =
    failedUrls[current.url] || !current.url ? FALLBACK_IMG : current.url;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!imageContainerRef.current) return;
    const { left, top, width, height } =
      imageContainerRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - left) / width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - top) / height) * 100));
    setZoomOrigin({ x, y });
  };

  return (
    <div className="flex flex-col-reverse lg:flex-row gap-3 lg:gap-4">
      {/* Vertical Thumbnail Strip (Desktop) / Dots + Mini Strip (Mobile) */}
      {safeMedia.length > 1 && (
        <div className="flex lg:flex-col gap-2 overflow-x-auto lg:overflow-y-auto lg:max-h-[70vh] pb-1 lg:pb-0 lg:w-20 shrink-0">
          {safeMedia.map((item, idx) => {
            const thumbUrl =
              failedUrls[item.url] || !item.url ? FALLBACK_IMG : item.url;
            const active = idx === activeIndex;
            return (
              <button
                key={item._id || `${item.url}-${idx}`}
                type="button"
                onClick={() => onSelectIndex(idx)}
                aria-label={`View image ${idx + 1} of ${safeMedia.length}`}
                className={`relative aspect-[4/5] w-16 lg:w-full shrink-0 overflow-hidden rounded-xl border transition-all ${
                  active
                    ? "border-zinc-950 ring-2 ring-zinc-950/20 dark:border-white dark:ring-white/30"
                    : "border-zinc-200 opacity-70 hover:opacity-100 dark:border-zinc-800"
                }`}
              >
                {item.type === "video" ? (
                  <div className="flex h-full w-full items-center justify-center bg-zinc-900 text-white">
                    <Play className="h-4 w-4 fill-current" />
                  </div>
                ) : (
                  <img
                    src={thumbUrl}
                    alt={`${title} thumbnail ${idx + 1}`}
                    loading="lazy"
                    onError={() =>
                      setFailedUrls((prev) => ({ ...prev, [item.url]: true }))
                    }
                    className="h-full w-full object-cover"
                  />
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Main Image Frame (capped at 70vh so buy box stays above fold) */}
      <div className="relative flex-1">
        <div
          ref={imageContainerRef}
          onMouseEnter={() => current.type !== "video" && setIsZoomed(true)}
          onMouseLeave={() => setIsZoomed(false)}
          onMouseMove={handleMouseMove}
          onClick={onOpenLightbox}
          onTouchStart={(e) => setTouchStartX(e.targetTouches[0].clientX)}
          onTouchEnd={(e) => {
            if (touchStartX === null) return;
            const diff = touchStartX - e.changedTouches[0].clientX;
            if (diff > 45) {
              onSelectIndex((activeIndex + 1) % safeMedia.length);
            } else if (diff < -45) {
              onSelectIndex(
                (activeIndex - 1 + safeMedia.length) % safeMedia.length
              );
            }
            setTouchStartX(null);
          }}
          className="relative aspect-[4/5] max-h-[70vh] w-full overflow-hidden rounded-2xl border border-zinc-200/80 bg-zinc-100 cursor-zoom-in dark:border-zinc-800 dark:bg-zinc-900"
        >
          {current.type === "video" ? (
            <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-zinc-950 text-white p-6 text-center">
              <Play className="h-12 w-12 fill-current text-amber-500" />
              <p className="text-xs font-medium uppercase tracking-widest text-zinc-300">
                Click to view product video
              </p>
            </div>
          ) : (
            <img
              src={currentUrl}
              alt={`${title} - view ${activeIndex + 1}`}
              onError={() =>
                setFailedUrls((prev) => ({ ...prev, [current.url]: true }))
              }
              style={{
                transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
              }}
              className={`h-full w-full object-cover transition-transform duration-300 ease-out ${
                isZoomed ? "scale-150" : "scale-100"
              }`}
            />
          )}

          {discountBadge && (
            <span className="absolute top-3.5 left-3.5 rounded-full bg-zinc-950/90 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white backdrop-blur dark:bg-amber-600">
              {discountBadge}
            </span>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenLightbox();
            }}
            aria-label="Open fullscreen gallery"
            className="absolute bottom-3.5 right-3.5 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-zinc-900 shadow-md backdrop-blur transition-transform hover:scale-105 dark:bg-zinc-900/90 dark:text-white"
          >
            <Expand className="h-4 w-4" />
          </button>

          {safeMedia.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectIndex(
                    (activeIndex - 1 + safeMedia.length) % safeMedia.length
                  );
                }}
                aria-label="Previous image"
                className="lg:hidden absolute left-2.5 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-white/85 text-zinc-900 shadow"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectIndex((activeIndex + 1) % safeMedia.length);
                }}
                aria-label="Next image"
                className="lg:hidden absolute right-2.5 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-white/85 text-zinc-900 shadow"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </>
          )}
        </div>

        {/* Mobile Dots */}
        {safeMedia.length > 1 && (
          <div className="mt-2.5 flex items-center justify-center gap-1.5 lg:hidden">
            {safeMedia.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onSelectIndex(idx)}
                aria-label={`Go to slide ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all ${
                  idx === activeIndex
                    ? "w-5 bg-zinc-950 dark:bg-white"
                    : "w-1.5 bg-zinc-300 dark:bg-zinc-700"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
