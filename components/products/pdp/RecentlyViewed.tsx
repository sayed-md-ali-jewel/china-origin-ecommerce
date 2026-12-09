"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { IProduct } from "@/types";
import { formatBDT } from "./formatBDT";

interface RecentItem {
  _id: string;
  slug: string;
  title: string;
  image: string;
  price: number;
  brand?: string;
}

interface RecentlyViewedProps {
  currentProduct: IProduct;
}

const STORAGE_KEY = "aura_recently_viewed";

export function RecentlyViewed({ currentProduct }: RecentlyViewedProps) {
  const [items, setItems] = useState<RecentItem[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed: RecentItem[] = raw ? JSON.parse(raw) : [];
      const currentPrice =
        currentProduct.salePrice && currentProduct.salePrice > 0
          ? currentProduct.salePrice
          : currentProduct.basePrice || currentProduct.price || 0;

      const entry: RecentItem = {
        _id: String(currentProduct._id),
        slug: currentProduct.slug,
        title: currentProduct.title,
        image:
          currentProduct.images?.[0] ||
          "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?q=80&w=600",
        price: currentPrice,
        brand: currentProduct.brand,
      };

      const filtered = parsed.filter((i) => i._id !== entry._id);
      setItems(filtered.slice(0, 5));

      const updated = [entry, ...filtered].slice(0, 8);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage errors
    }
  }, [currentProduct]);

  if (items.length === 0) return null;

  return (
    <section className="pt-10 border-t border-[var(--sf-border)] dark:border-zinc-800 space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="font-serif text-xl font-bold tracking-tight text-[var(--sf-title)] dark:text-white">
          Recently Viewed
        </h2>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {items.map((item) => (
          <Link
            key={item._id}
            href={`/products/${item.slug}`}
            className="group sf-card-hover rounded-xl border border-[var(--sf-border)] bg-[var(--sf-surface-bg)] overflow-hidden hover:-translate-y-0.5 dark:border-zinc-800 dark:bg-zinc-900"
          >
            <div className="aspect-[4/5] overflow-hidden bg-zinc-100 dark:bg-zinc-950">
              <img
                src={item.image}
                alt={item.title}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
            </div>
            <div className="p-3 space-y-1">
              {item.brand && (
                <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--sf-subtitle)]">
                  {item.brand}
                </p>
              )}
              <p className="text-xs font-semibold text-[var(--sf-title)] dark:text-zinc-100 line-clamp-1">
                {item.title}
              </p>
              <p className="text-xs font-bold tabular-nums text-[var(--sf-title)] dark:text-white">
                {formatBDT(item.price)}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
