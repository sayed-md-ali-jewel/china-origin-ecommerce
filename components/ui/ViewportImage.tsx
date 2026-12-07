"use client";

import { useState, useEffect, useRef } from "react";
import Image, { ImageProps } from "next/image";

interface ViewportImageProps extends Omit<ImageProps, "onLoad"> {
  rootMargin?: string;
  fallbackSrc?: string;
  className?: string;
  wrapperClassName?: string;
}

/**
 * High-performance viewport-aware image renderer.
 * Delays mounting and fetching images until they approach the viewport (IntersectionObserver),
 * preventing massive DOM nodes, decode delays, and bandwidth waste when thousands of product images exist.
 */
export default function ViewportImage({
  src,
  alt,
  fill = true,
  priority = false,
  rootMargin = "250px 0px",
  fallbackSrc = "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?q=80&w=800&auto=format&fit=crop",
  className = "",
  wrapperClassName = "",
  sizes = "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw",
  quality = 80,
  ...rest
}: ViewportImageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isInViewport, setIsInViewport] = useState(priority);
  const [isLoaded, setIsLoaded] = useState(false);
  const [currentSrc, setCurrentSrc] = useState(src || fallbackSrc);

  // Synchronize when src prop changes (e.g. color variant switch)
  useEffect(() => {
    setCurrentSrc(src || fallbackSrc);
    setIsLoaded(false);
  }, [src, fallbackSrc]);

  useEffect(() => {
    // If priority is true, render immediately
    if (priority) {
      setIsInViewport(true);
      return;
    }

    const node = containerRef.current;
    if (!node || typeof window === "undefined" || !("IntersectionObserver" in window)) {
      setIsInViewport(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry.isIntersecting || entry.intersectionRatio > 0) {
          setIsInViewport(true);
          observer.disconnect(); // Once in view, we keep it mounted
        }
      },
      {
        rootMargin,
        threshold: 0.01,
      }
    );

    observer.observe(node);

    return () => {
      observer.disconnect();
    };
  }, [priority, rootMargin]);

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full overflow-hidden ${wrapperClassName}`}
    >
      {/* Lightweight skeleton shimmer while waiting for viewport intersection or image decoding */}
      {!isLoaded && (
        <div className="absolute inset-0 bg-zinc-100 dark:bg-zinc-800 animate-pulse transition-opacity duration-300 pointer-events-none" />
      )}

      {isInViewport && (
        <Image
          src={currentSrc}
          alt={alt}
          fill={fill}
          priority={priority}
          sizes={sizes}
          quality={quality}
          decoding="async"
          loading={priority ? "eager" : "lazy"}
          onLoad={() => setIsLoaded(true)}
          onError={() => {
            if (currentSrc !== fallbackSrc) {
              setCurrentSrc(fallbackSrc);
            }
            setIsLoaded(true);
          }}
          className={`transition-opacity duration-500 ease-out ${
            isLoaded ? "opacity-100" : "opacity-0"
          } ${className}`}
          {...rest}
        />
      )}
    </div>
  );
}

