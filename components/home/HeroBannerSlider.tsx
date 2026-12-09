"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { IBanner } from "@/types";
import { StorefrontContainer } from "@/components/ui/StorefrontUI";
import {
  ArrowRight,
  Layers,
  Sparkles,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

const FALLBACK_HERO: IBanner = {
  _id: "default-hero",
  image:
    "https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?q=80&w=2000&auto=format&fit=crop",
  title: "Refined Everyday Wear. Factory-Direct Scale.",
  subtitle:
    "Discover curated apparel for Men, Women, and Kids sourced directly from China-origin textile mills—available for instant single-piece checkout or commercial bulk runs.",
  link: "/shop",
  position: "hero",
  isActive: true,
  order: 0,
};

export default function HeroBannerSlider({
  banners = [],
  brandName,
}: {
  banners?: IBanner[];
  brandName: string;
}) {
  const slides = banners.length > 0 ? banners : [FALLBACK_HERO];
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % slides.length);
  }, [slides.length]);

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  }, [slides.length]);

  useEffect(() => {
    if (slides.length <= 1 || isPaused) return;
    const timer = setInterval(goNext, 6000);
    return () => clearInterval(timer);
  }, [slides.length, isPaused, goNext]);

  const current = slides[activeIndex] || slides[0];

  return (
    <section
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={(e) => setTouchStartX(e.targetTouches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchStartX === null || slides.length <= 1) return;
        const diff = touchStartX - e.changedTouches[0].clientX;
        if (diff > 50) goNext();
        else if (diff < -50) goPrev();
        setTouchStartX(null);
      }}
      className="relative w-full min-h-[480px] sm:min-h-[560px] lg:min-h-[640px] xl:min-h-[680px] flex items-center bg-zinc-950 text-white overflow-hidden"
    >
      {/* Stacked Crossfade + Subtle Zoom Background Slides (Zero Flicker) */}
      <div className="absolute inset-0 z-0">
        {slides.map((slide, idx) => {
          const isActive = idx === activeIndex;
          return (
            <div
              key={slide._id || `${slide.image}-${idx}`}
              aria-hidden={!isActive}
              className={`absolute inset-0 transition-all duration-700 ease-out motion-reduce:transition-none ${
                isActive
                  ? "opacity-100 scale-100 z-0"
                  : "opacity-0 scale-105 -z-10 pointer-events-none motion-reduce:scale-100"
              }`}
            >
              <Image
                src={slide.image}
                alt={slide.title || `${brandName} flagship collection`}
                fill
                priority={idx === 0}
                loading={idx === 0 ? "eager" : "lazy"}
                className="object-cover object-center opacity-50"
                sizes="100vw"
              />
            </div>
          );
        })}
        <div className="absolute inset-0 bg-gradient-to-r from-zinc-950 via-zinc-950/75 to-zinc-950/25" />
        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-zinc-950/60 to-transparent" />
      </div>

      {/* Foreground Content */}
      <StorefrontContainer className="relative z-10 py-16 sm:py-24 lg:py-28">
        <div
          key={current._id || activeIndex}
          className="max-w-2xl space-y-6 animate-[fadeIn_450ms_ease-out] motion-reduce:animate-none"
        >
          <div
            style={{
              borderColor: "color-mix(in srgb, var(--sf-accent) 45%, transparent)",
              backgroundColor: "color-mix(in srgb, var(--sf-accent) 18%, transparent)",
              color: "var(--sf-accent)",
            }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-[11px] font-semibold uppercase tracking-widest backdrop-blur-sm brightness-125"
          >
            <Sparkles className="w-3.5 h-3.5" /> China-Origin Direct &amp; B2B Supply
          </div>

          <h1 className="sf-hero-heading text-white leading-[1.08] tracking-tight">
            {current.title}
          </h1>

          {current.subtitle && (
            <p className="text-zinc-200/90 text-sm sm:text-base font-normal leading-relaxed max-w-xl">
              {current.subtitle}
            </p>
          )}

          <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
            <Link
              href={current.link || "/shop"}
              className="sf-btn h-12 px-7 bg-[var(--sf-btn-bg)] text-[var(--sf-btn-text)] hover:bg-[var(--sf-btn-hover)] border border-white/15 rounded-xl uppercase tracking-wider transition-all duration-200 hover:-translate-y-0.5 inline-flex items-center justify-center gap-2 shadow-lg"
            >
              Shop Now <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/bulk-order"
              className="sf-btn h-12 px-7 border border-zinc-500/70 bg-zinc-900/60 hover:bg-zinc-800/90 hover:border-[var(--sf-accent)] text-white rounded-xl uppercase tracking-wider transition-all duration-200 hover:-translate-y-0.5 inline-flex items-center justify-center gap-2 backdrop-blur-md"
            >
              <Layers className="w-4 h-4 text-[var(--sf-accent)] brightness-125" /> Wholesale &amp; Bulk
            </Link>
          </div>

          <div className="pt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-[12px] text-zinc-300/90">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[var(--sf-accent)] brightness-125" /> Direct Mill Pricing
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[var(--sf-accent)] brightness-125" /> 64-District Delivery
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[var(--sf-accent)] brightness-125" /> Instant Buy Now Checkout
            </span>
          </div>
        </div>
      </StorefrontContainer>

      {/* Slider Controls */}
      {slides.length > 1 && (
        <>
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous slide"
            className="hidden sm:flex absolute left-5 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-black/35 hover:bg-black/70 border border-white/15 text-white items-center justify-center backdrop-blur-md transition-all hover:scale-105"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next slide"
            className="hidden sm:flex absolute right-5 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-black/35 hover:bg-black/70 border border-white/15 text-white items-center justify-center backdrop-blur-md transition-all hover:scale-105"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
            {slides.map((s, idx) => (
              <button
                key={s._id || idx}
                type="button"
                aria-label={`Go to slide ${idx + 1}`}
                onClick={() => setActiveIndex(idx)}
                className={`h-2 rounded-full transition-all duration-300 ${
                  idx === activeIndex
                    ? "w-8 bg-[var(--sf-accent)] brightness-125 shadow-sm"
                    : "w-2 bg-white/40 hover:bg-white/75"
                }`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
