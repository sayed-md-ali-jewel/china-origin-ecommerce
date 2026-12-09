"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Sparkles,
  Search,
  Plus,
  Check,
  X,
  Loader2,
  Package,
} from "lucide-react";
import { IProduct } from "@/types";
import { formatBDT } from "@/components/products/pdp/formatBDT";

interface Step6FrequentlyBoughtProps {
  currentProductId?: string;
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  discountPercent: number;
  onChangeDiscount: (pct: number) => void;
}

export function Step6FrequentlyBought({
  currentProductId,
  selectedIds,
  onChange,
  discountPercent,
  onChangeDiscount,
}: Step6FrequentlyBoughtProps) {
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [catalog, setCatalog] = useState<IProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [knownProducts, setKnownProducts] = useState<Record<string, IProduct>>({});

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const qs = new URLSearchParams({
          limit: "24",
          ...(categoryFilter !== "all" ? { category: categoryFilter } : {}),
          ...(query.trim() ? { search: query.trim() } : {}),
        });
        const res = await fetch(`/api/products?${qs.toString()}`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = await res.json();
        const list: IProduct[] = (data.products || []).filter(
          (p: IProduct) => p._id !== currentProductId
        );
        if (!cancelled) {
          setCatalog(list);
          setKnownProducts((prev) => {
            const next = { ...prev };
            for (const item of list) {
              next[item._id] = item;
            }
            return next;
          });
        }
      } catch {
        // Ignore
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, categoryFilter, currentProductId]);

  const selectedProducts = useMemo(
    () => selectedIds.map((id) => knownProducts[id]).filter(Boolean),
    [selectedIds, knownProducts]
  );

  const toggleProduct = (product: IProduct) => {
    setKnownProducts((prev) => ({ ...prev, [product._id]: product }));
    if (selectedIds.includes(product._id)) {
      onChange(selectedIds.filter((id) => id !== product._id));
    } else {
      onChange([...selectedIds, product._id]);
    }
  };

  const getSellingPrice = (p: IProduct) =>
    p.salePrice && p.salePrice > 0 ? p.salePrice : p.basePrice || p.price || 0;

  return (
    <div className="space-y-5">
      {/* Modern Header & Bundle Discount Card */}
      <div className="rounded-[10px] border border-[#E8EAEF] bg-white px-5 py-4 flex flex-wrap items-center justify-between gap-4 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-start gap-3 text-xs">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-600 border border-amber-200/70 shrink-0 dark:bg-amber-950/40 dark:border-amber-900/50 dark:text-amber-400">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              Frequently Bought Together (Complete the Look)
            </p>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
              {selectedIds.length > 0
                ? `Showing your ${selectedIds.length} manually curated companion product(s) on the product page.`
                : "No products selected — storefront will automatically show related products from the same category."}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-2 sm:pt-1">
          <div className="relative w-44 rounded-[5px] border border-slate-200 bg-white dark:border-zinc-700 dark:bg-zinc-950 focus-within:border-indigo-600 transition-colors">
            <label
              htmlFor="fbt-discount-pct"
              className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[10.5px] font-semibold !text-slate-500 dark:!text-zinc-400"
            >
              Bundle Discount (%)
            </label>
            <input
              id="fbt-discount-pct"
              type="number"
              min={0}
              max={50}
              step={1}
              value={discountPercent === 0 ? "" : discountPercent}
              placeholder="0"
              onChange={(e) => {
                const raw = e.target.value;
                if (raw === "") {
                  onChangeDiscount(0);
                  return;
                }
                onChangeDiscount(
                  Math.min(50, Math.max(0, Number(raw) || 0))
                );
              }}
              className="h-10 w-full !bg-transparent !border-0 !ring-0 pl-3 pr-7 text-xs font-bold tabular-nums text-slate-900 dark:text-white focus:!outline-none"
            />
            <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
              %
            </span>
          </div>

          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={() => onChange([])}
              className="h-10 rounded-[5px] border border-slate-200 bg-slate-50 px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 transition-colors"
            >
              Clear All (Use Auto)
            </button>
          )}
        </div>
      </div>

      {/* Selected Companions */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-300">
            Selected Companion Products ({selectedIds.length})
          </h3>
          <span className="text-[11px] text-slate-400">
            Recommended: 2–3 products
          </span>
        </div>

        {selectedIds.length === 0 ? (
          <div className="rounded-[10px] border border-dashed border-slate-200 dark:border-zinc-800 py-6 px-4 text-center text-xs text-slate-500 dark:text-zinc-400">
            Automatic mode active. Pick products below if you want to hand-pick companions.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {selectedIds.map((id) => {
              const item = knownProducts[id];
              return (
                <div
                  key={id}
                  className="flex items-center justify-between gap-2.5 rounded-[8px] border border-indigo-200 bg-indigo-50/40 p-2.5 text-xs dark:border-indigo-900/50 dark:bg-indigo-950/20"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {item?.images?.[0] ? (
                      <img
                        src={item.images[0]}
                        alt={item.title}
                        className="h-11 w-9 rounded-[5px] object-cover border border-slate-200 dark:border-zinc-700 shrink-0"
                      />
                    ) : (
                      <div className="h-11 w-9 rounded-[5px] bg-slate-100 dark:bg-zinc-800 flex items-center justify-center shrink-0">
                        <Package className="h-4 w-4 text-slate-400" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 dark:text-white truncate">
                        {item?.title || `Product (${id.slice(-6)})`}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                        {item
                          ? `${item.brand} · ${formatBDT(getSellingPrice(item))}`
                          : "Saved companion"}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onChange(selectedIds.filter((x) => x !== id))}
                    aria-label="Remove companion"
                    className="rounded-[5px] p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 transition-colors shrink-0"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Catalog Picker */}
      <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-zinc-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="relative flex-1 rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-indigo-600 transition-colors">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products by title, brand, or tag..."
              className="h-10 w-full !bg-transparent !border-0 !ring-0 pl-8 pr-3 text-xs text-slate-900 dark:text-zinc-100 focus:!outline-none"
            />
          </div>

          <div className="flex items-center gap-1.5">
            {["all", "men", "women", "kids"].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`h-8 rounded-[5px] border px-3 text-[11px] font-semibold uppercase transition-colors ${
                  categoryFilter === cat
                    ? "border-indigo-600 bg-indigo-600 text-white"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="py-10 text-center text-xs text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin mx-auto mb-1.5 text-indigo-600" />
            Loading catalog products...
          </div>
        ) : catalog.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500">
            No matching products found.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[380px] overflow-y-auto pr-1">
            {catalog.map((p) => {
              const isSelected = selectedIds.includes(p._id);
              const price = getSellingPrice(p);
              return (
                <button
                  key={p._id}
                  type="button"
                  onClick={() => toggleProduct(p)}
                  className={`flex items-center justify-between gap-2.5 rounded-[8px] border p-2.5 text-left text-xs transition-all ${
                    isSelected
                      ? "border-indigo-600 bg-indigo-50/60 ring-1 ring-indigo-600 dark:border-indigo-500 dark:bg-indigo-950/30"
                      : "border-slate-200 bg-white hover:border-slate-300 dark:border-zinc-800 dark:bg-zinc-900"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {p.images?.[0] ? (
                      <img
                        src={p.images[0]}
                        alt={p.title}
                        className="h-11 w-9 rounded-[5px] object-cover border border-slate-200 dark:border-zinc-700 shrink-0"
                      />
                    ) : (
                      <div className="h-11 w-9 rounded-[5px] bg-slate-100 dark:bg-zinc-800 flex items-center justify-center shrink-0">
                        <Package className="h-4 w-4 text-slate-400" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 dark:text-white truncate">
                        {p.title}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                        {p.category.toUpperCase()} · {formatBDT(price)}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-full shrink-0 ${
                      isSelected
                        ? "bg-indigo-600 text-white"
                        : "border border-slate-200 text-slate-400 dark:border-zinc-700"
                    }`}
                  >
                    {isSelected ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Plus className="h-3.5 w-3.5" />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
