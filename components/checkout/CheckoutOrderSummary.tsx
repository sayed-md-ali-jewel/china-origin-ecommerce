"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ICartItem } from "@/types";
import { groupCartItems } from "@/lib/cartGrouping";
import { formatBDT } from "@/components/products/pdp/formatBDT";
import {
  Lock,
  Loader2,
  Plus,
  Minus,
  Trash2,
  Tag,
  X,
  ShieldCheck,
  RotateCcw,
  Banknote,
  MessageCircle,
  ChevronDown,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";

interface CheckoutOrderSummaryProps {
  items: ICartItem[];
  subtotal: number;
  discountAmount: number;
  couponCode: string;
  shippingFee: number;
  total: number;
  orderType: "retail" | "bulk";
  payAdvanceOnly: boolean;
  advanceAmount: number;
  balanceDue: number;
  isSubmitting: boolean;
  canSubmit: boolean;
  missingHint?: string;
  onUpdateQuantity: (productId: string, size: string, color: string, qty: number) => void;
  onRemoveItem: (productId: string, size: string, color: string) => void;
  onUpdateComboQuantity?: (bundleId: string, delta: number) => void;
  onRemoveCombo?: (bundleId: string) => void;
  onApplyCoupon: (code: string, discount: number) => void;
  onRemoveCoupon: () => void;
  onPlaceOrder: () => void;
}

export function CheckoutOrderSummary({
  items,
  subtotal,
  discountAmount,
  couponCode,
  shippingFee,
  total,
  orderType,
  payAdvanceOnly,
  advanceAmount,
  balanceDue,
  isSubmitting,
  canSubmit,
  missingHint,
  onUpdateQuantity,
  onRemoveItem,
  onUpdateComboQuantity,
  onRemoveCombo,
  onApplyCoupon,
  onRemoveCoupon,
  onPlaceOrder,
}: CheckoutOrderSummaryProps) {
  const [showAllItems, setShowAllItems] = useState(false);
  const [promoInput, setPromoInput] = useState("");
  const [checkingPromo, setCheckingPromo] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const groupedEntries = groupCartItems(items);
  const visibleEntries = showAllItems ? groupedEntries : groupedEntries.slice(0, 4);
  const totalPcs = items.reduce((sum, it) => sum + it.quantity, 0);
  const dueNow = orderType === "bulk" && payAdvanceOnly ? advanceAmount : total;

  const handleApplyPromo = async () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) return;
    setCheckingPromo(true);
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, subtotal }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Invalid or expired promo code");
      } else {
        onApplyCoupon(code, data.discountAmount || 0);
        setPromoInput("");
        toast.success(`Promo "${code}" applied!`);
      }
    } catch {
      toast.error("Could not validate promo code");
    } finally {
      setCheckingPromo(false);
    }
  };

  const summaryContent = (
    <div className="space-y-5">
      {/* Items List */}
      <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
        {visibleEntries.map((entry) => {
          if (entry.type === "combo") {
            return (
              <div
                key={entry.key}
                className="py-3 first:pt-0"
              >
                <div
                  style={{
                    borderColor:
                      "color-mix(in srgb, var(--sf-accent) 32%, var(--sf-border))",
                    backgroundColor:
                      "color-mix(in srgb, var(--sf-accent) 6%, var(--sf-surface-bg))",
                  }}
                  className="rounded-xl border p-3 space-y-2.5"
                >
                  <div
                    style={{
                      borderColor:
                        "color-mix(in srgb, var(--sf-accent) 22%, var(--sf-border))",
                    }}
                    className="flex items-center justify-between gap-2 pb-2 border-b"
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[var(--sf-accent)] dark:text-emerald-300">
                        <Sparkles className="h-3 w-3" />
                        Combo ({entry.items.length} items)
                      </span>
                      {entry.discountPercent > 0 && (
                        <span className="rounded bg-[var(--sf-accent)] px-1.5 py-0.5 text-[10px] font-bold text-white">
                          -{entry.discountPercent}%
                        </span>
                      )}
                    </div>
                    {onRemoveCombo && (
                      <button
                        type="button"
                        onClick={() => onRemoveCombo(entry.bundleId)}
                        aria-label="Remove combo"
                        title="Remove combo"
                        className="text-zinc-400 hover:text-rose-600 p-0.5"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="space-y-2">
                    {entry.items.map((item) => (
                      <div
                        key={`${item.productId}-${item.size}-${item.color}`}
                        className="flex items-center gap-2.5"
                      >
                        <img
                          src={item.image || "/placeholder.jpg"}
                          alt={item.title}
                          className="h-11 w-10 shrink-0 rounded-md border border-zinc-200 object-cover bg-zinc-100 dark:border-zinc-800"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 line-clamp-1">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-zinc-500">
                            {item.color} · Size {item.size} ·{" "}
                            <span className="font-semibold text-zinc-700 dark:text-zinc-300">
                              Qty {item.quantity}
                            </span>
                          </p>
                        </div>
                        <div className="text-right tabular-nums shrink-0">
                          <span className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 block">
                            {formatBDT(item.activePrice * item.quantity)}
                          </span>
                          {item.quantity > 1 && (
                            <span className="text-[10px] text-zinc-400">
                              {formatBDT(item.activePrice)} &times; {item.quantity}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div
                    style={{
                      borderColor:
                        "color-mix(in srgb, var(--sf-accent) 22%, var(--sf-border))",
                    }}
                    className="flex items-center justify-between pt-2 border-t"
                  >
                    {onUpdateComboQuantity ? (
                      <div className="inline-flex h-7 items-center rounded-lg border border-zinc-200 bg-white dark:border-zinc-700 dark:bg-zinc-950">
                        <button
                          type="button"
                          onClick={() =>
                            entry.quantity > 1
                              ? onUpdateComboQuantity(entry.bundleId, -1)
                              : onRemoveCombo?.(entry.bundleId)
                          }
                          aria-label="Decrease combo quantity"
                          className="px-2 text-zinc-500 hover:text-zinc-900"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-6 text-center text-[11px] font-bold tabular-nums">
                          {entry.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateComboQuantity(entry.bundleId, 1)}
                          aria-label="Increase combo quantity"
                          className="px-2 text-zinc-500 hover:text-zinc-900"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    ) : (
                      <span className="text-[11px] font-semibold text-zinc-500">
                        Qty: {entry.quantity}
                      </span>
                    )}

                    <div className="text-right tabular-nums shrink-0">
                      <p className="text-xs font-bold text-zinc-950 dark:text-white">
                        {formatBDT(entry.totalPrice)}
                      </p>
                      {entry.quantity > 1 && (
                        <p className="text-[10px] text-zinc-400">
                          {formatBDT(entry.unitComboPrice)}/combo
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          }

          const { item } = entry;
          return (
          <div
            key={entry.key}
            className="flex items-start gap-3 py-3 first:pt-0"
          >
            <img
              src={item.image || "/placeholder.jpg"}
              alt={item.title}
              className="h-16 w-14 shrink-0 rounded-lg border border-zinc-200 object-cover bg-zinc-100 dark:border-zinc-800"
            />
            <div className="flex-1 min-w-0 space-y-1">
              <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 line-clamp-1">
                {item.title}
              </p>
              <p className="text-[11px] text-zinc-500">
                {item.color} · Size {item.size}
              </p>

              <div className="flex items-center gap-2 pt-0.5">
                <div className="inline-flex h-7 items-center rounded-lg border border-zinc-200 bg-white dark:border-zinc-700 dark:bg-zinc-950">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateQuantity(
                        item.productId,
                        item.size,
                        item.color,
                        Math.max(1, item.quantity - 1)
                      )
                    }
                    aria-label="Decrease quantity"
                    className="px-2 text-zinc-500 hover:text-zinc-900"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="w-6 text-center text-[11px] font-bold tabular-nums">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateQuantity(
                        item.productId,
                        item.size,
                        item.color,
                        item.quantity + 1
                      )
                    }
                    aria-label="Increase quantity"
                    className="px-2 text-zinc-500 hover:text-zinc-900"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onRemoveItem(item.productId, item.size, item.color)
                  }
                  aria-label={`Remove ${item.title}`}
                  className="text-zinc-400 hover:text-rose-600 p-1"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="text-right tabular-nums shrink-0">
              <p className="text-xs font-bold text-zinc-950 dark:text-white">
                {formatBDT(item.activePrice * item.quantity)}
              </p>
              {item.quantity > 1 && (
                <p className="text-[10px] text-zinc-400">
                  {formatBDT(item.activePrice)}/pc
                </p>
              )}
            </div>
          </div>
          );
        })}
      </div>

      {groupedEntries.length > 4 && (
        <button
          type="button"
          onClick={() => setShowAllItems((p) => !p)}
          className="text-xs font-semibold text-amber-700 hover:underline dark:text-amber-400"
        >
          {showAllItems ? "Show fewer items" : `Show all ${groupedEntries.length} items`}
        </button>
      )}

      {/* Promo Code */}
      <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 space-y-2">
        {couponCode ? (
          <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs dark:border-emerald-900/50 dark:bg-emerald-950/30">
            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-800 dark:text-emerald-300">
              <Tag className="h-3.5 w-3.5" />
              {couponCode} applied (-{formatBDT(discountAmount)})
            </span>
            <button
              type="button"
              onClick={onRemoveCoupon}
              className="text-emerald-700 hover:text-emerald-950"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <div className="flex gap-2">
            <div className="relative flex-1 rounded-[5px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-zinc-900 dark:focus-within:border-white transition-colors">
              <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[10px] font-semibold !text-zinc-500">
                Promo Code
              </label>
              <input
                type="text"
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value)}
                placeholder="Enter code"
                className="h-10 w-full px-3 !bg-transparent !border-0 !ring-0 text-xs uppercase text-zinc-900 dark:text-zinc-100 focus:!outline-none"
              />
            </div>
            <button
              type="button"
              disabled={checkingPromo || !promoInput.trim()}
              onClick={handleApplyPromo}
              className="h-10 !rounded-[5px] border border-zinc-300 bg-zinc-50 px-4 text-xs font-bold text-zinc-800 hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
            >
              {checkingPromo ? "..." : "Apply"}
            </button>
          </div>
        )}
      </div>

      {/* Price Breakdown */}
      <div className="space-y-2 pt-3 border-t border-zinc-200 dark:border-zinc-800 text-xs tabular-nums">
        <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
          <span>
            Subtotal ({items.length} style{items.length === 1 ? "" : "s"}, {totalPcs} pcs)
          </span>
          <span className="font-semibold text-zinc-900 dark:text-zinc-100">
            {formatBDT(subtotal)}
          </span>
        </div>

        {discountAmount > 0 && (
          <div className="flex justify-between text-emerald-700 dark:text-emerald-400 font-semibold">
            <span>You save</span>
            <span>-{formatBDT(discountAmount)}</span>
          </div>
        )}

        <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
          <span>Shipping Fee</span>
          <span className="font-semibold text-zinc-900 dark:text-zinc-100">
            {shippingFee === 0 ? "Free" : formatBDT(shippingFee)}
          </span>
        </div>

        <div className="flex justify-between items-baseline pt-3 border-t border-zinc-200 dark:border-zinc-800">
          <span className="text-sm font-bold text-zinc-950 dark:text-white">
            Total Order Value
          </span>
          <span className="text-xl font-bold text-zinc-950 dark:text-white">
            {formatBDT(total)}
          </span>
        </div>

        {orderType === "bulk" && payAdvanceOnly && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 space-y-1 dark:border-amber-900/50 dark:bg-amber-950/30">
            <div className="flex justify-between font-bold text-amber-900 dark:text-amber-200">
              <span>Advance Deposit Due Now (40%)</span>
              <span>{formatBDT(advanceAmount)}</span>
            </div>
            <div className="flex justify-between text-[11px] text-amber-800/80 dark:text-amber-300/80">
              <span>Balance Due Before Shipment (60%)</span>
              <span>{formatBDT(balanceDue)}</span>
            </div>
          </div>
        )}
      </div>

      {/* Primary Place Order CTA */}
      <div className="space-y-3 pt-1">
        <button
          type="button"
          onClick={onPlaceOrder}
          disabled={isSubmitting}
          className="w-full inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[var(--sf-btn-bg)] px-5 text-xs font-bold uppercase tracking-wider text-[var(--sf-btn-text)] shadow-sm hover:bg-[var(--sf-btn-hover)] active:scale-[0.99] transition-all disabled:opacity-50 dark:bg-amber-600 dark:hover:bg-amber-700"
        >
          {isSubmitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Lock className="h-4 w-4" />
          )}
          <span>
            {isSubmitting
              ? "Processing Order..."
              : orderType === "bulk" && payAdvanceOnly
              ? `Place Order & Pay Deposit · ${formatBDT(dueNow)}`
              : `Place Order · ${formatBDT(dueNow)}`}
          </span>
        </button>

        <p className="text-[11px] text-center text-zinc-500 dark:text-zinc-400">
          By placing your order you agree to our{" "}
          <Link href="/terms" className="underline hover:text-zinc-900">
            Terms
          </Link>
          ,{" "}
          <Link href="/privacy" className="underline hover:text-zinc-900">
            Privacy
          </Link>{" "}
          &amp;{" "}
          <Link href="/faq" className="underline hover:text-zinc-900">
            Return Policy
          </Link>
          .
        </p>

        {/* Trust & Support Strip */}
        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800 text-[11px] text-zinc-600 dark:text-zinc-400">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
            <span>256-Bit Encrypted</span>
          </div>
          <div className="flex items-center gap-1.5">
            <RotateCcw className="h-3.5 w-3.5 text-amber-600 shrink-0" />
            <span>7-Day Easy Exchange</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Banknote className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
            <span>COD Available</span>
          </div>
          <Link
            href="/contact"
            className="flex items-center gap-1.5 hover:text-zinc-950 dark:hover:text-white"
          >
            <MessageCircle className="h-3.5 w-3.5 text-amber-600 shrink-0" />
            <span>Need help? 24/7</span>
          </Link>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Collapsible Summary */}
      <div className="lg:hidden rounded-2xl border border-zinc-200 bg-white overflow-hidden dark:border-zinc-800 dark:bg-zinc-900">
        <button
          type="button"
          onClick={() => setMobileOpen((p) => !p)}
          className="flex w-full items-center justify-between px-4 py-3.5 text-xs font-bold"
        >
          <span className="flex items-center gap-2 text-zinc-900 dark:text-zinc-100">
            Order Summary ({totalPcs} pcs)
            <ChevronDown
              className={`h-4 w-4 transition-transform ${
                mobileOpen ? "rotate-180" : ""
              }`}
            />
          </span>
          <span className="text-sm font-bold tabular-nums text-zinc-950 dark:text-white">
            {formatBDT(dueNow)}
          </span>
        </button>
        {mobileOpen && (
          <div className="border-t border-zinc-100 p-4 dark:border-zinc-800">
            {summaryContent}
          </div>
        )}
      </div>

      {/* Desktop Sticky Summary */}
      <aside className="hidden lg:block lg:sticky lg:top-24 rounded-2xl border border-zinc-200/90 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-zinc-100 dark:border-zinc-800">
          <h2 className="font-serif text-lg font-bold text-zinc-950 dark:text-white">
            Order Summary
          </h2>
          <Link
            href="/cart"
            className="text-xs font-semibold text-amber-700 hover:underline dark:text-amber-400"
          >
            Edit bag
          </Link>
        </div>
        {summaryContent}
      </aside>
    </>
  );
}
