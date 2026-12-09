"use client";

import React, { useEffect, useRef, useState } from "react";

interface LazyImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
  priority?: boolean;
  rootMargin?: string;
  wrapperClassName?: string;
  onImageError?: () => void;
}

/**
 * Viewport-driven lazy image:
 * The `src` attribute is NOT attached to the DOM <img> until the container enters the viewport
 * (unless `priority` is true). Includes a smooth fade-in and skeleton placeholder.
 */
export function LazyImage({
  src,
  alt,
  priority = false,
  rootMargin = "120px 0px",
  className = "",
  wrapperClassName = "h-full w-full",
  onImageError,
  ...rest
}: LazyImageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState<boolean>(priority);
  const [loaded, setLoaded] = useState<boolean>(false);

  useEffect(() => {
    if (priority || inView) return;
    const el = containerRef.current;
    if (!el) return;

    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setInView(true);
            observer.disconnect();
            break;
          }
        }
      },
      { rootMargin, threshold: 0.01 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [priority, inView, rootMargin]);

  return (
    <div ref={containerRef} className={`relative overflow-hidden ${wrapperClassName}`}>
      {!loaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 animate-pulse bg-zinc-200/70 dark:bg-zinc-800/70"
        />
      )}
      <img
        src={inView ? src : undefined}
        data-src={!inView ? src : undefined}
        alt={alt}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => {
          setLoaded(true);
          onImageError?.();
        }}
        className={`${className} transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${
          loaded ? "opacity-100" : "opacity-0"
        }`}
        {...rest}
      />
    </div>
  );
}
