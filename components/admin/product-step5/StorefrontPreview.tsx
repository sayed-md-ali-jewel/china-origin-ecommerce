"use client";

import React, { useMemo, useState } from "react";
import { Smartphone, Store, Building2, Package, Check } from "lucide-react";
import {
  IBulkTierDiscount,
  IProductColor,
  IProductMedia,
  IProductSize,
  IProductVariant,
} from "@/types";
import { computeTierRows } from "./b2bMath";
import { AdminOnlyStrip } from "./AdminOnlyStrip";

interface StorefrontPreviewProps {
  formData: {
    title: string;
    brand: string;
    styleId: string;
    category: string;
    subCategory: string;
    basePrice: string | number;
    salePrice: string | number;
    purchasePrice: string | number;
    description: string;
    isBulkAvailable: boolean;
    moq: string | number;
    sizeSetPacks: string;
  };
  bullets: string[];
  colors: IProductColor[];
  sizes: IProductSize[];
  variants: IProductVariant[];
  mediaList: IProductMedia[];
  bulkTiers: IBulkTierDiscount[];
}

export function StorefrontPreview({
  formData,
  bullets,
  colors,
  sizes,
  variants,
  mediaList,
  bulkTiers,
}: StorefrontPreviewProps) {
  const [tab, setTab] = useState<"retail" | "wholesale" | "mobile">("retail");
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [selectedSizeName, setSelectedSizeName] = useState(sizes[0]?.name || "");
  const [activeImgIdx, setActiveImgIdx] = useState(0);

  const msrp = Number(formData.basePrice) || 0;
  const sale = Number(formData.salePrice) || 0;
  const sellingPrice = sale > 0 && sale < msrp ? sale : msrp;
  const costPrice = Number(formData.purchasePrice) || 0;
  const discountPct =
    sale > 0 && msrp > sale ? Math.round(((msrp - sale) / msrp) * 100) : 0;

  const activeColor = colors[selectedColorIdx] || colors[0];

  const galleryImages = useMemo(() => {
    const colorId = activeColor?._id || activeColor?.name;
    const colorMatched = mediaList.filter(
      (m) =>
        m.type === "image" &&
        m.url &&
        (m.colorId === colorId || m.colorId === activeColor?.name)
    );
    if (colorMatched.length > 0) return colorMatched;
    const coverFirst = [...mediaList].sort((a, b) =>
      a.isCover === b.isCover ? 0 : a.isCover ? -1 : 1
    );
    return coverFirst.filter((m) => m.type === "image" && m.url);
  }, [mediaList, activeColor]);

  const mainImage =
    galleryImages[activeImgIdx]?.url ||
    activeColor?.images?.[0] ||
    "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?q=80&w=900";

  const totalStock = variants.reduce((sum, v) => sum + (v.stock || 0), 0);
  const moq = Number(formData.moq) || 0;
  const tierRows = computeTierRows(bulkTiers, sellingPrice, costPrice, moq);

  const isSizeOutOfStock = (sizeName: string) => {
    if (!activeColor) return false;
    const cid = activeColor._id || activeColor.name;
    const v = variants.find(
      (item) =>
        (item.colorId === cid ||
          item.colorId.trim().toLowerCase() === activeColor.name.trim().toLowerCase()) &&
        item.size.trim().toLowerCase() === sizeName.trim().toLowerCase()
    );
    return v ? (v.stock || 0) <= 0 : false;
  };

  const renderProductBody = (isMobileFrame: boolean) => (
    <div className={isMobileFrame ? "space-y-3" : "space-y-3.5"}>
      {/* Image */}
      <div className="relative aspect-[4/4.2] w-full overflow-hidden rounded-xl border border-neutral-200 bg-neutral-100 dark:border-zinc-800 dark:bg-zinc-950">
        <img
          src={mainImage}
          alt={formData.title || "Preview"}
          className="h-full w-full object-cover"
        />
        {discountPct > 0 && (
          <span className="absolute top-2.5 left-2.5 rounded-full bg-rose-600 px-2.5 py-0.5 text-[10px] font-bold text-white">
            -{discountPct}% OFF
          </span>
        )}
      </div>

      {/* Thumbnails */}
      {galleryImages.length > 1 && (
        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {galleryImages.slice(0, 5).map((img, i) => (
            <button
              key={img._id || i}
              type="button"
              onClick={() => setActiveImgIdx(i)}
              className={`h-11 w-11 shrink-0 overflow-hidden rounded-lg border ${
                i === activeImgIdx
                  ? "border-indigo-600 ring-2 ring-indigo-500/25"
                  : "border-neutral-200 opacity-75 hover:opacity-100 dark:border-zinc-700"
              }`}
            >
              <img src={img.url} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}

      {/* Meta & Title */}
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="font-mono font-bold uppercase text-indigo-600 dark:text-indigo-400">
            {formData.brand || "BRAND"} · {formData.styleId || "STYLE"}
          </span>
          <span className="text-neutral-300">•</span>
          <span className="capitalize text-neutral-500 dark:text-zinc-400">
            {formData.category} / {formData.subCategory}
          </span>
        </div>
        <h4 className="text-base font-bold text-neutral-900 dark:text-zinc-100 leading-snug">
          {formData.title || "Untitled Garment Style"}
        </h4>
      </div>

      {/* Price */}
      <div className="flex items-baseline gap-2 tabular-nums">
        <span className="text-lg font-bold text-neutral-900 dark:text-zinc-100">
          ৳{sellingPrice.toLocaleString()}
        </span>
        {discountPct > 0 && (
          <span className="text-xs text-neutral-400 line-through">
            ৳{msrp.toLocaleString()}
          </span>
        )}
      </div>

      {/* Wholesale Banner when in wholesale tab */}
      {tab === "wholesale" && (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3 space-y-2 dark:border-indigo-900/60 dark:bg-indigo-950/30">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-indigo-900 dark:text-indigo-200">
              {formData.isBulkAvailable
                ? `Wholesale MOQ: ${moq} pcs`
                : "Wholesale Disabled"}
            </span>
            {formData.sizeSetPacks && (
              <span className="inline-flex items-center gap-1 text-[11px] text-indigo-700 dark:text-indigo-300">
                <Package className="h-3 w-3" />
                {formData.sizeSetPacks}
              </span>
            )}
          </div>
          {formData.isBulkAvailable && tierRows.length > 0 && (
            <div className="grid grid-cols-3 gap-1.5 text-[11px]">
              {tierRows.map((t) => (
                <div
                  key={t.tierNumber}
                  className="rounded-lg bg-white px-2 py-1.5 border border-indigo-100 dark:bg-zinc-900 dark:border-zinc-800"
                >
                  <p className="text-neutral-500">{t.rangeLabel}</p>
                  <p className="font-bold text-indigo-700 dark:text-indigo-300 tabular-nums">
                    ৳{t.unitPrice.toLocaleString()}
                  </p>
                  <p className="text-[10px] text-emerald-600">{t.discountPercent}% OFF</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Swatches */}
      {colors.length > 0 && (
        <div className="space-y-1">
          <p className="text-[11px] font-medium text-neutral-500">
            Color: <strong className="text-neutral-800 dark:text-zinc-200">{activeColor?.name}</strong>
          </p>
          <div className="flex flex-wrap gap-1.5">
            {colors.map((c, idx) => (
              <button
                key={c._id || c.name}
                type="button"
                onClick={() => {
                  setSelectedColorIdx(idx);
                  setActiveImgIdx(0);
                }}
                title={c.name}
                className={`h-6 w-6 rounded-full border transition-all ${
                  idx === selectedColorIdx
                    ? "ring-2 ring-indigo-600 ring-offset-2 border-black/20"
                    : "border-black/15"
                }`}
                style={{ backgroundColor: c.hex || "#d4d4d8" }}
              />
            ))}
          </div>
        </div>
      )}

      {/* Sizes */}
      {sizes.length > 0 && (
        <div className="space-y-1">
          <p className="text-[11px] font-medium text-neutral-500">Size</p>
          <div className="flex flex-wrap gap-1.5">
            {sizes.map((s) => {
              const oos = isSizeOutOfStock(s.name);
              const active = selectedSizeName === s.name;
              return (
                <button
                  key={s.name}
                  type="button"
                  onClick={() => setSelectedSizeName(s.name)}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-all ${
                    oos
                      ? "border-dashed border-neutral-200 bg-neutral-50 text-neutral-400 line-through dark:border-zinc-800 dark:bg-zinc-900"
                      : active
                      ? "border-neutral-900 bg-neutral-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                      : "border-neutral-200 bg-white text-neutral-700 hover:border-neutral-300 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                  }`}
                >
                  {s.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Description & Bullets */}
      {formData.description && (
        <p className="text-xs text-neutral-600 dark:text-zinc-300 leading-relaxed line-clamp-3">
          {formData.description}
        </p>
      )}
      {bullets.filter((b) => b.trim()).length > 0 && (
        <ul className="space-y-1 text-[11px] text-neutral-600 dark:text-zinc-400">
          {bullets
            .filter((b) => b.trim())
            .slice(0, 3)
            .map((b, i) => (
              <li key={i} className="flex items-start gap-1.5">
                <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span>{b}</span>
              </li>
            ))}
        </ul>
      )}
    </div>
  );

  return (
    <div className="rounded-2xl border border-neutral-200/90 bg-white shadow-xs overflow-hidden dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex items-center justify-between border-b border-neutral-100 bg-neutral-50/70 px-4 py-2.5 dark:border-zinc-800 dark:bg-zinc-800/40">
        <span className="text-xs font-semibold text-neutral-800 dark:text-zinc-100">
          Storefront Preview
        </span>

        <div className="inline-flex rounded-lg border border-neutral-200 bg-white p-0.5 text-[11px] dark:border-zinc-700 dark:bg-zinc-900">
          <button
            type="button"
            onClick={() => setTab("retail")}
            className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium ${
              tab === "retail"
                ? "bg-indigo-600 text-white"
                : "text-neutral-500 hover:text-neutral-800 dark:text-zinc-400"
            }`}
          >
            <Store className="h-3 w-3" />
            Retail
          </button>
          <button
            type="button"
            onClick={() => setTab("wholesale")}
            className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium ${
              tab === "wholesale"
                ? "bg-indigo-600 text-white"
                : "text-neutral-500 hover:text-neutral-800 dark:text-zinc-400"
            }`}
          >
            <Building2 className="h-3 w-3" />
            Wholesale
          </button>
          <button
            type="button"
            onClick={() => setTab("mobile")}
            className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium ${
              tab === "mobile"
                ? "bg-indigo-600 text-white"
                : "text-neutral-500 hover:text-neutral-800 dark:text-zinc-400"
            }`}
          >
            <Smartphone className="h-3 w-3" />
            Mobile
          </button>
        </div>
      </div>

      <div className="p-4 space-y-3">
        <AdminOnlyStrip
          sellingPrice={sellingPrice}
          costPrice={costPrice}
          skuCount={variants.length}
          totalStock={totalStock}
        />

        {tab === "mobile" ? (
          <div className="mx-auto w-full max-w-[320px] rounded-[24px] border-4 border-neutral-900 bg-white p-3 shadow-lg dark:border-zinc-700 dark:bg-zinc-950">
            <div className="mx-auto mb-2.5 h-1 w-12 rounded-full bg-neutral-200 dark:bg-zinc-800" />
            {renderProductBody(true)}
          </div>
        ) : (
          renderProductBody(false)
        )}
      </div>
    </div>
  );
}
