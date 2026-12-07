"use client";

import { useState } from "react";
import { IBulkTier, IProduct } from "@/types";
import { formatCurrency } from "@/lib/utils";
import { calculateProductPrice, resolvePrice, calculateBulkTierDiscount } from "@/lib/pricing";
import { useCartStore } from "@/store/useCartStore";
import { Layers, Calculator, ShoppingBag, ArrowRight, CheckCircle2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";

interface BulkTierTableProps {
  product: IProduct;
  selectedSize: string;
  selectedColor: string;
}

export default function BulkTierTable({
  product,
  selectedSize,
  selectedColor,
}: BulkTierTableProps) {
  const [calculatorQty, setCalculatorQty] = useState<number>(product.moq || 20);
  const { addItem } = useCartStore();

  const hasBulkTiers = product.bulkTiers && product.bulkTiers.length > 0;
  const hasLegacyBulkPricing = product.bulkPricing && product.bulkPricing.length > 0;

  if (!product.isBulkAvailable || (!hasBulkTiers && !hasLegacyBulkPricing)) {
    return null;
  }

  const basePrice = resolvePrice(product, selectedColor, selectedSize);

  // Calculate pricing using either percentage bulkTiers or fixed bulkPricing
  let calculation: {
    unitPrice: number;
    totalPrice: number;
    savings: number;
    discountPercent: number;
  };

  if (hasBulkTiers) {
    const tierCalc = calculateBulkTierDiscount(basePrice, calculatorQty, product.bulkTiers);
    calculation = {
      unitPrice: tierCalc.discountedUnitPrice,
      totalPrice: tierCalc.totalPrice,
      savings: Math.max(0, Math.round((basePrice * calculatorQty - tierCalc.totalPrice) * 100) / 100),
      discountPercent: tierCalc.discountPercent,
    };
  } else {
    const legacyCalc = calculateProductPrice(product, calculatorQty);
    calculation = {
      unitPrice: legacyCalc.unitPrice,
      totalPrice: legacyCalc.totalPrice,
      savings: legacyCalc.savings,
      discountPercent: Math.round(((basePrice - legacyCalc.unitPrice) / basePrice) * 100),
    };
  }

  const retailPrice = basePrice;

  const handleAddBulkToCart = () => {
    if (calculatorQty < (product.moq || 1)) {
      toast.error(`Minimum order quantity for bulk rates is ${product.moq} pcs.`);
      return;
    }

    addItem({
      productId: product._id,
      title: product.title,
      slug: product.slug,
      image: product.images?.[0] || "/placeholder.jpg",
      basePrice: calculation.unitPrice,
      quantity: calculatorQty,
      size: selectedSize,
      color: selectedColor,
      moq: product.moq || 1,
      bulkPricing: product.bulkPricing || [],
      isBulkAvailable: true,
    });

    toast.success(`Added ${calculatorQty} pcs of ${product.title} to bag at volume discount.`);
  };

  return (
    <div className="bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/60 rounded-xl p-5 sm:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-amber-200/60 dark:border-amber-900/60 pb-4">
        <div className="flex items-center gap-2">
          <Layers className="w-5 h-5 text-amber-700 dark:text-amber-400" />
          <h3 className="text-base font-bold uppercase tracking-wider text-amber-950 dark:text-amber-200">
            Wholesale & Volume Pricing Tiers
          </h3>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold px-2.5 py-1 bg-amber-200/70 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200 rounded-full">
            MOQ: {product.moq || 1} pcs
          </span>
          {product.sizeSetPacks && (
            <span className="text-xs text-zinc-500 hidden sm:inline">
              Pre-pack: {product.sizeSetPacks}
            </span>
          )}
        </div>
      </div>

      {/* Tier Price Matrix Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {hasBulkTiers
          ? product.bulkTiers?.map((tier, idx) => {
              const isActive =
                calculatorQty >= tier.minQty &&
                (!product.bulkTiers?.[idx + 1] || calculatorQty < product.bulkTiers[idx + 1].minQty);
              const unitRate =
                Math.round(basePrice * (1 - tier.discountPercent / 100) * 100) / 100;

              return (
                <div
                  key={idx}
                  onClick={() => setCalculatorQty(tier.minQty)}
                  className={`p-3 rounded-lg border text-center cursor-pointer transition ${
                    isActive
                      ? "bg-amber-600 text-white border-amber-600 shadow-md transform -translate-y-0.5"
                      : "bg-white dark:bg-zinc-900 border-amber-200 dark:border-amber-900/40 hover:border-amber-400 text-zinc-800 dark:text-zinc-200"
                  }`}
                >
                  <p
                    className={`text-[11px] font-bold uppercase tracking-wider ${
                      isActive ? "text-amber-100" : "text-zinc-500"
                    }`}
                  >
                    {tier.minQty}+ pcs
                  </p>
                  <p className="text-lg font-extrabold mt-1">
                    {formatCurrency(unitRate)}
                    <span
                      className={`text-[10px] font-normal ${
                        isActive ? "text-amber-100" : "text-zinc-400"
                      }`}
                    >
                      /pc
                    </span>
                  </p>
                  <span
                    className={`inline-block mt-1 text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-green-100 dark:bg-green-950 text-green-700 dark:text-green-300"
                    }`}
                  >
                    Save {tier.discountPercent}%
                  </span>
                </div>
              );
            })
          : product.bulkPricing?.map((tier, idx) => {
              const isActive =
                calculatorQty >= tier.minQty &&
                (tier.maxQty === 0 || tier.maxQty >= 999999 || calculatorQty <= tier.maxQty);

              const percentSavings = Math.round(
                ((retailPrice - tier.pricePerUnit) / retailPrice) * 100
              );

              return (
                <div
                  key={idx}
                  onClick={() => setCalculatorQty(tier.minQty)}
                  className={`p-3 rounded-lg border text-center cursor-pointer transition ${
                    isActive
                      ? "bg-amber-600 text-white border-amber-600 shadow-md transform -translate-y-0.5"
                      : "bg-white dark:bg-zinc-900 border-amber-200 dark:border-amber-900/40 hover:border-amber-400 text-zinc-800 dark:text-zinc-200"
                  }`}
                >
                  <p
                    className={`text-[11px] font-bold uppercase tracking-wider ${
                      isActive ? "text-amber-100" : "text-zinc-500"
                    }`}
                  >
                    {tier.minQty}
                    {tier.maxQty && tier.maxQty < 999999 ? ` - ${tier.maxQty}` : "+"} pcs
                  </p>
                  <p className="text-lg font-extrabold mt-1">
                    {formatCurrency(tier.pricePerUnit)}
                    <span
                      className={`text-[10px] font-normal ${
                        isActive ? "text-amber-100" : "text-zinc-400"
                      }`}
                    >
                      /pc
                    </span>
                  </p>
                  {percentSavings > 0 && (
                    <span
                      className={`inline-block mt-1 text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                        isActive
                          ? "bg-white/20 text-white"
                          : "bg-green-100 dark:bg-green-950 text-green-700 dark:text-green-300"
                      }`}
                    >
                      Save {percentSavings}%
                    </span>
                  )}
                </div>
              );
            })}
      </div>

      {/* Live Total Calculator */}
      <div className="bg-white dark:bg-zinc-900 p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 space-y-4">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
          <Calculator className="w-4 h-4" /> Live Volume Total Calculator
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 whitespace-nowrap">
              Order Quantity:
            </label>
            <div className="flex items-center">
              <input
                type="number"
                min={product.moq || 1}
                value={calculatorQty}
                onChange={(e) => setCalculatorQty(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-24 px-3 py-1.5 text-sm font-bold bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              <span className="text-xs text-zinc-500 ml-2">units</span>
            </div>
          </div>

          <div className="flex items-baseline gap-4 sm:text-right">
            <div>
              <span className="text-xs text-zinc-500 block">Unit Rate</span>
              <span className="text-base font-bold text-amber-700 dark:text-amber-400">
                {formatCurrency(calculation.unitPrice)}
              </span>
            </div>
            <div>
              <span className="text-xs text-zinc-500 block">Estimated Total</span>
              <span className="text-xl font-extrabold text-zinc-900 dark:text-zinc-100">
                {formatCurrency(calculation.totalPrice)}
              </span>
            </div>
          </div>
        </div>

        {calculation.savings > 0 && (
          <p className="text-xs text-green-700 dark:text-green-400 font-medium flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            Total Volume Discount Savings: <strong>{formatCurrency(calculation.savings)}</strong>
          </p>
        )}

        {calculatorQty < (product.moq || 1) && (
          <p className="text-xs text-amber-700 dark:text-amber-400 font-medium flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            Below Minimum Order Quantity of {product.moq} pcs for bulk tier discounts.
          </p>
        )}

        {/* Action Buttons */}
        <div className="pt-2 flex flex-col sm:flex-row gap-3">
          <button
            onClick={handleAddBulkToCart}
            className="flex-1 py-3 px-4 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow transition"
          >
            <ShoppingBag className="w-4 h-4" /> Add {calculatorQty} Pcs To Bag
          </button>
          <Link
            href={`/bulk-order?prefillProduct=${product._id}&prefillQty=${calculatorQty}`}
            className="py-3 px-5 border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition text-center"
          >
            Request Custom RFQ Quote <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}

