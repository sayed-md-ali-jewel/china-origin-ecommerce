"use client";

import React, { useMemo, useState } from "react";
import ProductCard from "@/components/products/ProductCard";
import { ModernSelect } from "@/components/ui/ModernSelect";
import {
  StorefrontContainer,
  StorefrontProductGrid,
  StorefrontSectionHeader,
} from "@/components/ui/StorefrontUI";
import { IProduct } from "@/types";

interface HomeProductSectionProps {
  eyebrow: string;
  title: string;
  actionLabel: string;
  actionHref: string;
  products: IProduct[];
  emptyText: string;
  prioritizeFirstRow?: boolean;
}

const GENDER_OPTIONS = [
  { id: "all", label: "All" },
  { id: "men", label: "Men" },
  { id: "women", label: "Women" },
  { id: "kids", label: "Kids" },
  { id: "teen", label: "Teen" },
  { id: "sports", label: "Sports" },
];

export function HomeProductSection({
  eyebrow,
  title,
  actionLabel,
  actionHref,
  products,
  emptyText,
  prioritizeFirstRow = false,
}: HomeProductSectionProps) {
  const [selectedGender, setSelectedGender] = useState("all");
  const [selectedType, setSelectedType] = useState("all");

  const productTypes = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.subCategory && p.subCategory.trim()) {
        set.add(p.subCategory.trim());
      }
    });
    return Array.from(set).sort();
  }, [products]);

  const filtered = useMemo(() => {
    return products.filter((p) => {
      if (selectedGender !== "all") {
        const cat = (p.category || "").toLowerCase();
        if (cat !== selectedGender) return false;
      }
      if (selectedType !== "all") {
        const sub = (p.subCategory || "").toLowerCase();
        if (sub !== selectedType.toLowerCase()) return false;
      }
      return true;
    });
  }, [products, selectedGender, selectedType]);

  const displayed = filtered.slice(0, 5);
  const hasFilters = selectedGender !== "all" || selectedType !== "all";

  return (
    <StorefrontContainer className="space-y-6">
      <StorefrontSectionHeader
        eyebrow={eyebrow}
        title={title}
        actionLabel={actionLabel}
        actionHref={actionHref}
      />

      {/* Inline Gender & Product Type Filters */}
      {products.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Gender Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {GENDER_OPTIONS.map((g) => {
              const active = selectedGender === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setSelectedGender(g.id)}
                  className={`h-8 rounded-full border px-3.5 text-xs font-semibold transition-all ${
                    active
                      ? "border-[var(--sf-tab-active-bg)] bg-[var(--sf-tab-active-bg)] text-[var(--sf-tab-active-text)] dark:border-amber-500 dark:bg-amber-600"
                      : "border-zinc-200 bg-[var(--sf-surface-bg)] text-[var(--sf-subtitle)] hover:border-zinc-400 hover:text-[var(--sf-title)] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
                  }`}
                >
                  {g.label}
                </button>
              );
            })}
          </div>

          {/* Product Type Select */}
          <div className="flex items-center gap-2">
            <label
              htmlFor={`type-${title.replace(/\s+/g, "-").toLowerCase()}`}
              className="text-[11px] font-bold uppercase tracking-wider text-zinc-400"
            >
              Product Type:
            </label>
            <ModernSelect
              id={`type-${title.replace(/\s+/g, "-").toLowerCase()}`}
              value={selectedType}
              onChange={setSelectedType}
              ariaLabel="Filter by product type"
              align="right"
              triggerClassName="h-8 rounded-full px-3.5"
              options={[
                { value: "all", label: "All Types" },
                ...productTypes.map((t) => ({ value: t, label: t })),
              ]}
            />

            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setSelectedGender("all");
                  setSelectedType("all");
                }}
                className="text-xs font-semibold text-amber-700 hover:underline dark:text-amber-400"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      )}

      {/* Grid or Empty State */}
      {displayed.length > 0 ? (
        <StorefrontProductGrid>
          {displayed.map((product, idx) => (
            <ProductCard
              key={product._id}
              product={product}
              priority={prioritizeFirstRow && idx < 5}
            />
          ))}
        </StorefrontProductGrid>
      ) : (
        <div className="rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800 py-10 text-center space-y-2">
          <p className="text-xs text-zinc-500">
            {hasFilters
              ? "No products match this gender and product type filter in this section."
              : emptyText}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSelectedGender("all");
                setSelectedType("all");
              }}
              className="text-xs font-semibold text-amber-700 underline dark:text-amber-400"
            >
              Reset filters
            </button>
          )}
        </div>
      )}
    </StorefrontContainer>
  );
}
