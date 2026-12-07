"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Building2, ChevronDown, Package, FileText, ShoppingBag } from "lucide-react";
import { IBulkTier, IBulkTierDiscount } from "@/types";
import { formatBDT } from "./formatBDT";

interface BulkPricingPanelProps {
  isVerifiedB2B: boolean;
  moq: number;
  sizeSetPacks?: string;
  retailPrice: number;
  bulkTiers?: IBulkTierDiscount[];
  bulkPricing?: IBulkTier[];
  productId: string;
  onAddBulkOrder: (qty: number, unitPrice: number) => void;
}

export function BulkPricingPanel({
  isVerifiedB2B,
  moq,
  sizeSetPacks,
  retailPrice,
  bulkTiers = [],
  bulkPricing = [],
  productId,
  onAddBulkOrder,
}: BulkPricingPanelProps) {
  const [expanded, setExpanded] = useState(isVerifiedB2B);
  const [calcQty, setCalcQty] = useState(Math.max(moq || 25, 25));

  const normalizedTiers = useMemo(() => {
    if (bulkTiers && bulkTiers.length > 0) {
      return [...bulkTiers]
        .sort((a, b) => a.minQty - b.minQty)
        .map((t, idx, arr) => {
          const next = arr[idx + 1];
          const range = next ? `${t.minQty}–${next.minQty - 1} pcs` : `${t.minQty}+ pcs`;
          const unitPrice = Math.round(retailPrice * (1 - (t.discountPercent || 0) / 100));
          return {
            minQty: t.minQty,
            range,
            discountPercent: t.discountPercent,
            unitPrice,
          };
        });
    }
    return [...bulkPricing]
      .sort((a, b) => a.minQty - b.minQty)
      .map((t) => {
        const range = t.maxQty ? `${t.minQty}–${t.maxQty} pcs` : `${t.minQty}+ pcs`;
        const discountPercent =
          retailPrice > 0 ? Math.round(((retailPrice - t.pricePerUnit) / retailPrice) * 100) : 0;
        return {
          minQty: t.minQty,
          range,
          discountPercent: Math.max(0, discountPercent),
          unitPrice: t.pricePerUnit,
        };
      });
  }, [bulkTiers, bulkPricing, retailPrice]);

  const quote = useMemo(() => {
    let matched = normalizedTiers[0];
    for (const t of normalizedTiers) {
      if (calcQty >= t.minQty) matched = t;
    }
    const unitPrice =
      matched && calcQty >= matched.minQty ? matched.unitPrice : retailPrice;
    return {
      unitPrice,
      total: unitPrice * calcQty,
      discountPercent: matched && calcQty >= matched.minQty ? matched.discountPercent : 0,
    };
  }, [calcQty, normalizedTiers, retailPrice]);

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white shadow-xs overflow-hidden dark:border-zinc-800 dark:bg-zinc-900">
      <button
        type="button"
        onClick={() => setExpanded((p) => !p)}
        className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left bg-zinc-50/70 hover:bg-zinc-100/70 transition-colors dark:bg-zinc-800/40 dark:hover:bg-zinc-800/70"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
            <Building2 className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-bold text-zinc-950 dark:text-white">
              Buying in bulk? Commercial Wholesale &amp; MOQ Tiers
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              MOQ {moq || 25} pcs {sizeSetPacks ? `· ${sizeSetPacks}` : ""} · Up to{" "}
              {normalizedTiers[normalizedTiers.length - 1]?.discountPercent || 20}% volume savings
            </p>
          </div>
        </div>
        <ChevronDown
          className={`h-4 w-4 text-zinc-500 transition-transform ${
            expanded ? "rotate-180" : ""
          }`}
        />
      </button>

      {expanded && (
        <div className="p-5 space-y-5 border-t border-zinc-100 dark:border-zinc-800">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-100 px-3 py-1 font-semibold text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200">
              MOQ: {moq || 25} pcs
            </span>
            {sizeSetPacks && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 font-medium text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                <Package className="h-3.5 w-3.5" />
                {sizeSetPacks}
              </span>
            )}
          </div>

          {normalizedTiers.length > 0 && (
            <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-zinc-50 dark:bg-zinc-800/60 border-b border-zinc-200 dark:border-zinc-800">
                    <th className="px-4 py-2.5 font-semibold text-zinc-600 dark:text-zinc-300">
                      Order Quantity
                    </th>
                    <th className="px-4 py-2.5 font-semibold text-zinc-600 dark:text-zinc-300">
                      Volume Discount
                    </th>
                    <th className="px-4 py-2.5 text-right font-semibold text-zinc-600 dark:text-zinc-300">
                      Unit Price
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {normalizedTiers.map((t) => (
                    <tr key={t.minQty}>
                      <td className="px-4 py-2.5 font-semibold text-zinc-900 dark:text-zinc-100">
                        {t.range}
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                          {t.discountPercent}% OFF
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-right font-bold tabular-nums text-zinc-950 dark:text-white">
                        {formatBDT(t.unitPrice)} / pc
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Quantity Price Calculator + Actions */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <label className="font-semibold text-zinc-700 dark:text-zinc-300">
                Calculate Bulk Qty:
              </label>
              <input
                type="number"
                min={moq || 1}
                value={calcQty}
                onChange={(e) => setCalcQty(Math.max(1, parseInt(e.target.value, 10) || 1))}
                className="h-9 w-24 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
              />
              <span className="tabular-nums text-zinc-700 dark:text-zinc-300">
                Unit: <strong className="text-zinc-950 dark:text-white">{formatBDT(quote.unitPrice)}</strong>
                {" · "}
                Total: <strong className="text-zinc-950 dark:text-white">{formatBDT(quote.total)}</strong>
                {quote.discountPercent > 0 && (
                  <span className="ml-1.5 text-emerald-600 font-semibold">
                    ({quote.discountPercent}% off)
                  </span>
                )}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onAddBulkOrder(calcQty, quote.unitPrice)}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-zinc-950 px-4 text-xs font-bold uppercase tracking-wider text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                Add Bulk Order
              </button>
              <Link
                href={`/bulk-order?productId=${productId}`}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-4 text-xs font-bold uppercase tracking-wider text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              >
                <FileText className="h-3.5 w-3.5" />
                Request Custom RFQ
              </Link>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
