"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Percent, Minus, Plus, Undo2, X } from "lucide-react";
import {
  IBulkTierDiscount,
  IProduct,
  IProductColor,
  IProductMedia,
  IProductSize,
  IProductVariant,
} from "@/types";
import { SectionCard } from "../product-step2/SectionCard";
import { ToggleRow } from "./ToggleRow";
import { PrePackBuilder } from "./PrePackBuilder";
import { TierLadder } from "./TierLadder";
import { PriceLadderChart } from "./PriceLadderChart";
import { WholesaleCalculator } from "./WholesaleCalculator";
import { ChangeSummary } from "./ChangeSummary";
import { computeTierRows, sortTiersByQty } from "./b2bMath";

interface Step5B2BPreviewProps {
  initialProduct?: Partial<IProduct>;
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
    isActive: boolean;
  };
  setFormDataField: (field: string, value: any) => void;
  bullets: string[];
  colors: IProductColor[];
  sizes: IProductSize[];
  variants: IProductVariant[];
  mediaList: IProductMedia[];
  bulkTiers: IBulkTierDiscount[];
  setBulkTiers: React.Dispatch<React.SetStateAction<IBulkTierDiscount[]>>;
  onJumpToStep: (step: number) => void;
  markDirty: () => void;
  sessionChanges: string[];
}

export function Step5B2BPreview({
  formData,
  setFormDataField,
  bullets,
  colors,
  sizes,
  variants,
  mediaList,
  bulkTiers,
  setBulkTiers,
  onJumpToStep,
  markDirty,
  sessionChanges,
}: Step5B2BPreviewProps) {
  const [undoTiers, setUndoTiers] = useState<IBulkTierDiscount[] | null>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    };
  }, []);

  const retailPrice = useMemo(() => {
    const msrp = Number(formData.basePrice) || 0;
    const sale = Number(formData.salePrice) || 0;
    return sale > 0 && sale < msrp ? sale : msrp;
  }, [formData.basePrice, formData.salePrice]);

  const costPrice = Number(formData.purchasePrice) || 0;
  const moq = Number(formData.moq) || 0;

  const triggerUndo = (prev: IBulkTierDiscount[]) => {
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    setUndoTiers(prev);
    undoTimerRef.current = setTimeout(() => setUndoTiers(null), 5000);
  };

  const handleUpdateTier = (
    index: number,
    field: keyof IBulkTierDiscount,
    value: number
  ) => {
    setBulkTiers((prev) =>
      prev.map((t, i) => (i === index ? { ...t, [field]: value } : t))
    );
    markDirty();
  };

  const handleAddTier = () => {
    const sorted = sortTiersByQty(bulkTiers);
    const last = sorted[sorted.length - 1];
    const nextQty = last ? Math.max(moq, last.minQty + 25) : Math.max(10, moq);
    const nextPct = last ? Math.min(80, last.discountPercent + 5) : 5;
    setBulkTiers((prev) => [...prev, { minQty: nextQty, discountPercent: nextPct }]);
    markDirty();
  };

  const handleDuplicateLast = () => {
    const sorted = sortTiersByQty(bulkTiers);
    const last = sorted[sorted.length - 1];
    if (!last) return;
    setBulkTiers((prev) => [
      ...prev,
      { minQty: last.minQty + 10, discountPercent: last.discountPercent },
    ]);
    markDirty();
  };

  const handleApplyPreset = (preset: IBulkTierDiscount[]) => {
    setBulkTiers(preset);
    markDirty();
  };

  const handleRemoveTier = (index: number) => {
    const prevSnapshot = [...bulkTiers];
    setBulkTiers((prev) => prev.filter((_, i) => i !== index));
    markDirty();
    triggerUndo(prevSnapshot);
  };

  return (
    <div className="w-full space-y-6">
      <div className="space-y-6">
          <SectionCard
            icon={<Percent className="h-4 w-4 text-indigo-600" />}
            iconBgClass="bg-indigo-50"
            title="B2B Bulk Discounts & MOQ Tiers"
            helperText="Configure commercial wholesale minimum order quantities and tiered pricing."
            badge={
              <span className="text-[11px] font-mono text-neutral-400">
                Step 5 / 5
              </span>
            }
          >
            <div className="space-y-5">
              {/* Settings Section */}
              <div className="space-y-4">
                <ToggleRow
                  enabled={formData.isBulkAvailable}
                  onToggle={(next) => {
                    setFormDataField("isBulkAvailable", next);
                    markDirty();
                  }}
                  title="Wholesale & Volume Orders"
                  description="Let verified B2B partners buy in bulk at tiered wholesale prices."
                />

                {!formData.isBulkAvailable ? (
                  <div className="rounded-xl border border-dashed border-neutral-200 bg-neutral-50/60 px-4 py-6 text-center text-xs text-neutral-500 dark:border-zinc-800 dark:bg-zinc-900/40 dark:text-zinc-400">
                    Wholesale ordering is currently off. Turn on the switch above to configure MOQ, pre-packs, and volume discount tiers.
                  </div>
                ) : (
                  <>
                    {/* MOQ (Compact) & Pre-Pack (Wide) */}
                    <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] lg:grid-cols-[260px_1fr] gap-5 items-start pt-1">
                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                          Minimum Order Quantity (MOQ)
                        </label>
                        <div className="flex h-10 items-stretch rounded-[8px] border border-[#E8EAEF] bg-white overflow-hidden focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 dark:border-zinc-700 dark:bg-zinc-900">
                          <button
                            type="button"
                            onClick={() => {
                              setFormDataField("moq", Math.max(1, moq - 5));
                              markDirty();
                            }}
                            aria-label="Decrease MOQ"
                            className="w-10 border-r border-[#E8EAEF] dark:border-zinc-700 text-slate-500 hover:bg-slate-50 hover:text-slate-800 dark:hover:bg-zinc-800 inline-flex items-center justify-center transition-colors shrink-0"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <div className="flex-1 flex items-center justify-center px-2">
                            <input
                              type="number"
                              min={1}
                              value={formData.moq}
                              onChange={(e) => {
                                setFormDataField("moq", e.target.value);
                                markDirty();
                              }}
                              className="!border-0 !bg-transparent !ring-0 !shadow-none w-full text-center text-sm font-semibold tabular-nums text-slate-900 focus:outline-none dark:text-zinc-100 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                            />
                            <span className="text-xs font-medium text-slate-400 shrink-0 pr-1">
                              pcs
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setFormDataField("moq", moq + 5);
                              markDirty();
                            }}
                            aria-label="Increase MOQ"
                            className="w-10 border-l border-[#E8EAEF] dark:border-zinc-700 text-slate-500 hover:bg-slate-50 hover:text-slate-800 dark:hover:bg-zinc-800 inline-flex items-center justify-center transition-colors shrink-0"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <p className="text-[11px] text-slate-400 dark:text-zinc-500">
                          Minimum total units required for a wholesale order.
                        </p>
                      </div>

                      <PrePackBuilder
                        value={formData.sizeSetPacks}
                        moq={moq}
                        sizes={sizes}
                        onChange={(next) => {
                          setFormDataField("sizeSetPacks", next);
                          markDirty();
                        }}
                      />
                    </div>

                    <div className="border-t border-neutral-100 dark:border-zinc-800" />

                    {/* Volume Tiers + Visual Price Ladder */}
                    <div className="space-y-4">
                      <TierLadder
                        tiers={bulkTiers}
                        retailPrice={retailPrice}
                        costPrice={costPrice}
                        moq={moq}
                        onUpdateTier={handleUpdateTier}
                        onAddTier={handleAddTier}
                        onDuplicateLast={handleDuplicateLast}
                        onApplyPreset={handleApplyPreset}
                        onRemoveTier={handleRemoveTier}
                      />

                      <PriceLadderChart
                        tiers={bulkTiers}
                        retailPrice={retailPrice}
                        costPrice={costPrice}
                        moq={moq}
                      />
                    </div>

                    <div className="border-t border-neutral-100 dark:border-zinc-800" />

                    {/* Try It Calculator */}
                    <WholesaleCalculator
                      tiers={bulkTiers}
                      retailPrice={retailPrice}
                      costPrice={costPrice}
                      defaultQty={Math.max(moq || 25, 50)}
                    />
                  </>
                )}
              </div>
            </div>
          </SectionCard>

          {/* Session Change Summary */}
          <ChangeSummary changes={sessionChanges} />
      </div>

      {/* Undo Toast */}
      {undoTiers && (
        <div className="fixed bottom-20 right-6 z-50 flex items-center gap-3 rounded-xl border border-neutral-800 bg-neutral-900 px-4 py-2.5 text-xs font-medium text-white shadow-none">
          <span>Discount tier removed</span>
          <button
            type="button"
            onClick={() => {
              if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
              setBulkTiers(undoTiers);
              markDirty();
              setUndoTiers(null);
            }}
            className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2 py-1 text-xs font-semibold text-white hover:bg-white/25"
          >
            <Undo2 className="h-3 w-3" />
            Undo
          </button>
          <button
            type="button"
            onClick={() => setUndoTiers(null)}
            className="text-neutral-400 hover:text-white"
            aria-label="Dismiss"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
