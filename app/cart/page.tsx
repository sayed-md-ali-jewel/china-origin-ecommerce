"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useCartStore } from "@/store/useCartStore";
import { groupCartItems } from "@/lib/cartGrouping";
import { formatCurrency } from "@/lib/utils";
import {
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  ShoppingBag,
  Tag,
  ShieldCheck,
  Truck,
  Layers,
  Sparkles,
  X,
} from "lucide-react";
import { toast } from "sonner";

export default function CartPage() {
  const {
    items,
    updateQuantity,
    removeItem,
    updateComboQuantity,
    removeCombo,
    clearCart,
    getSubtotal,
    getTotalPrice,
    couponCode,
    discountAmount,
    setCoupon,
    removeCoupon,
  } = useCartStore();

  const [inputCoupon, setInputCoupon] = useState("");
  const [isValidatingCoupon, setIsValidatingCoupon] = useState(false);

  const subtotal = getSubtotal();
  const totalPrice = getTotalPrice();
  const shippingFee = subtotal > 150 || subtotal === 0 ? 0 : 15;

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputCoupon.trim()) return;

    setIsValidatingCoupon(true);
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: inputCoupon.trim(), subtotal }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to validate coupon");

      setCoupon(data.code, data.discountAmount);
      toast.success(`Promo code applied: Save ${formatCurrency(data.discountAmount)}`);
      setInputCoupon("");
    } catch (err: any) {
      toast.error(err.message || "Invalid coupon code");
    } finally {
      setIsValidatingCoupon(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="sf-container py-20 text-center space-y-6">
        <div
          style={{
            backgroundColor: "color-mix(in srgb, var(--sf-accent) 10%, var(--sf-surface-bg))",
            color: "var(--sf-accent)",
          }}
          className="w-20 h-20 rounded-full flex items-center justify-center mx-auto"
        >
          <ShoppingBag className="w-10 h-10" />
        </div>
        <h1 className="font-serif text-3xl font-bold uppercase tracking-wider text-[var(--sf-title)] dark:text-zinc-100">
          Your Shopping Bag is Empty
        </h1>
        <p className="text-sm text-[var(--sf-subtitle)] max-w-md mx-auto">
          Explore our seasonal luxury collections or launch a commercial volume order in our Bulk Matrix sheet.
        </p>
        <div className="pt-4 flex flex-wrap justify-center gap-4">
          <Link
            href="/shop"
            className="px-6 py-3 bg-[var(--sf-btn-bg)] hover:bg-[var(--sf-btn-hover)] dark:bg-white text-[var(--sf-btn-text)] dark:text-zinc-950 text-xs font-bold uppercase tracking-widest rounded transition"
          >
            Explore Retail Apparel
          </Link>
          <Link
            href="/bulk-order"
            className="px-6 py-3 border border-[var(--sf-accent)] text-[var(--sf-accent)] hover:bg-[var(--sf-accent)] hover:text-white dark:text-amber-400 text-xs font-bold uppercase tracking-widest rounded transition"
          >
            Bulk Order Matrix
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="sf-container py-10 space-y-8">
      <div className="border-b border-[var(--sf-border)] dark:border-zinc-800 pb-4 flex justify-between items-end">
        <div>
          <h1 className="font-serif text-3xl font-bold uppercase tracking-wider text-[var(--sf-title)] dark:text-white">
            Shopping Bag & Review
          </h1>
          <p className="text-xs text-[var(--sf-subtitle)] mt-1">
            Review your retail and volume-discounted items before checkout.
          </p>
        </div>
        <button
          onClick={clearCart}
          className="text-xs text-zinc-400 hover:text-red-500 transition"
        >
          Clear All Items
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Items Table */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden shadow-sm">
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {groupCartItems(items).map((entry) => {
                if (entry.type === "combo") {
                  return (
                    <div
                      key={entry.key}
                      style={{
                        backgroundColor:
                          "color-mix(in srgb, var(--sf-accent) 6%, var(--sf-surface-bg))",
                      }}
                      className="p-5 space-y-4"
                    >
                      <div
                        style={{
                          borderColor:
                            "color-mix(in srgb, var(--sf-accent) 22%, var(--sf-border))",
                        }}
                        className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--sf-accent)] dark:text-emerald-300">
                            <Sparkles className="w-3.5 h-3.5" />
                            Frequently Bought Together Combo ({entry.items.length} items)
                          </span>
                          {entry.discountPercent > 0 && (
                            <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[var(--sf-accent)] text-white">
                              -{entry.discountPercent}% OFF
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => removeCombo(entry.bundleId)}
                          className="text-zinc-400 hover:text-red-500 transition p-1"
                          title="Remove combo"
                          aria-label="Remove combo"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="space-y-3">
                        {entry.items.map((item) => (
                          <div
                            key={`${item.productId}-${item.size}-${item.color}`}
                            className="flex items-center justify-between gap-4"
                          >
                            <div className="flex gap-3.5 items-center min-w-0">
                              <div className="relative w-14 h-16 bg-zinc-100 dark:bg-zinc-800 rounded-lg overflow-hidden flex-shrink-0">
                                <Image
                                  src={item.image}
                                  alt={item.title}
                                  fill
                                  className="object-cover"
                                  sizes="56px"
                                />
                              </div>
                              <div className="min-w-0">
                                <Link
                                  href={`/products/${item.slug}`}
                                  className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 hover:text-amber-700 dark:hover:text-amber-400 transition line-clamp-1"
                                >
                                  {item.title}
                                </Link>
                                <p className="text-xs text-zinc-500 mt-0.5">
                                  Size: <span className="font-bold">{item.size}</span> &bull; Color:{" "}
                                  <span className="font-bold">{item.color}</span> &bull; Qty:{" "}
                                  <span className="font-bold text-zinc-800 dark:text-zinc-200">
                                    {item.quantity}
                                  </span>
                                </p>
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="text-sm font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                                {formatCurrency(item.activePrice * item.quantity)}
                              </p>
                              {item.quantity > 1 && (
                                <p className="text-[11px] text-zinc-400 tabular-nums">
                                  {formatCurrency(item.activePrice)} &times; {item.quantity}
                                </p>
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
                        className="flex items-center justify-between pt-3 border-t"
                      >
                        <div className="flex items-center border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 rounded-lg">
                          <button
                            type="button"
                            onClick={() => updateComboQuantity(entry.bundleId, -1)}
                            className="p-2 text-zinc-500 hover:text-zinc-950 dark:hover:text-white"
                            aria-label="Decrease combo quantity"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-10 text-center text-xs font-bold tabular-nums">
                            {entry.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateComboQuantity(entry.bundleId, 1)}
                            className="p-2 text-zinc-500 hover:text-zinc-950 dark:hover:text-white"
                            aria-label="Increase combo quantity"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="text-right">
                          <p className="text-base font-bold text-zinc-900 dark:text-zinc-100 tabular-nums">
                            {formatCurrency(entry.totalPrice)}
                          </p>
                          {entry.quantity > 1 && (
                            <p className="text-[11px] text-zinc-400 tabular-nums">
                              {formatCurrency(entry.unitComboPrice)} / combo
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                }

                const { item } = entry;
                return (
                <div
                  key={entry.key}
                  className="p-5 flex flex-col sm:flex-row gap-5 items-start sm:items-center justify-between"
                >
                  <div className="flex gap-4 items-center">
                    <div className="relative w-20 h-24 bg-zinc-100 dark:bg-zinc-800 rounded-lg overflow-hidden flex-shrink-0">
                      <Image
                        src={item.image}
                        alt={item.title}
                        fill
                        className="object-cover"
                        sizes="100px"
                      />
                    </div>
                    <div>
                      <Link
                        href={`/products/${item.slug}`}
                        className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 hover:text-amber-700 dark:hover:text-amber-400 transition line-clamp-1"
                      >
                        {item.title}
                      </Link>
                      <p className="text-xs text-zinc-500 mt-0.5">
                        Size: <span className="font-bold">{item.size}</span> &bull; Color:{" "}
                        <span className="font-bold">{item.color}</span>
                      </p>
                      {item.isBulkAvailable && item.activePrice < item.basePrice && (
                        <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 px-2 py-0.5 rounded">
                          <Layers className="w-3 h-3" /> Volume Rate Applied
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-6 w-full sm:w-auto">
                    {/* Quantity controls */}
                    <div className="flex items-center border border-zinc-200 dark:border-zinc-700 rounded-lg">
                      <button
                        onClick={() =>
                          updateQuantity(
                            item.productId,
                            item.size,
                            item.color,
                            item.quantity - 1
                          )
                        }
                        className="p-2 text-zinc-500 hover:text-zinc-950 dark:hover:text-white"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-10 text-center text-xs font-bold">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() =>
                          updateQuantity(
                            item.productId,
                            item.size,
                            item.color,
                            item.quantity + 1
                          )
                        }
                        className="p-2 text-zinc-500 hover:text-zinc-950 dark:hover:text-white"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Price */}
                    <div className="text-right min-w-[90px]">
                      <p className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                        {formatCurrency(item.activePrice * item.quantity)}
                      </p>
                      <p className="text-[11px] text-zinc-400">
                        {formatCurrency(item.activePrice)} each
                      </p>
                    </div>

                    {/* Delete */}
                    <button
                      onClick={() => removeItem(item.productId, item.size, item.color)}
                      className="text-zinc-400 hover:text-red-500 transition"
                      title="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Order Summary & Coupon Card */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-[var(--sf-surface-bg)] dark:bg-zinc-900 border border-[var(--sf-border)] dark:border-zinc-800 rounded-xl p-6 shadow-sm space-y-6">
            <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-100 pb-3 border-b border-zinc-100 dark:border-zinc-800">
              Order Summary
            </h3>

            {/* Coupon Code Input */}
            <form onSubmit={handleApplyCoupon} className="space-y-2">
              <label className="text-xs font-semibold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5" /> Promo or Wholesale Code
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. WELCOME10, BULK20"
                  value={inputCoupon}
                  onChange={(e) => setInputCoupon(e.target.value)}
                  className="flex-1 p-2 text-xs bg-zinc-50 dark:bg-zinc-800 border border-[var(--sf-border)] dark:border-zinc-700 rounded-lg uppercase font-semibold"
                />
                <button
                  type="submit"
                  disabled={isValidatingCoupon}
                  className="px-4 py-2 bg-[var(--sf-btn-bg)] hover:bg-[var(--sf-btn-hover)] dark:bg-white dark:hover:bg-zinc-200 text-[var(--sf-btn-text)] dark:text-zinc-900 text-xs font-bold uppercase tracking-wider rounded-lg transition"
                >
                  {isValidatingCoupon ? "..." : "Apply"}
                </button>
              </div>

              {couponCode && (
                <div className="flex items-center justify-between p-2 bg-green-50 dark:bg-green-950/40 border border-green-200 dark:border-green-900 rounded-lg text-xs text-green-800 dark:text-green-300">
                  <span>Code <strong>{couponCode}</strong> applied</span>
                  <button
                    type="button"
                    onClick={removeCoupon}
                    className="text-red-500 font-bold hover:underline"
                  >
                    Remove
                  </button>
                </div>
              )}
            </form>

            {/* Price Calculations */}
            <div className="space-y-3 pt-2 text-sm border-t border-zinc-100 dark:border-zinc-800">
              <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                <span>Subtotal</span>
                <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                  {formatCurrency(subtotal)}
                </span>
              </div>

              {discountAmount > 0 && (
                <div className="flex justify-between text-green-700 dark:text-green-400">
                  <span>Discount</span>
                  <span>-{formatCurrency(discountAmount)}</span>
                </div>
              )}

              <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                <span>Estimated Shipping</span>
                <span>{shippingFee === 0 ? "FREE" : formatCurrency(shippingFee)}</span>
              </div>

              <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex justify-between items-baseline">
                <span className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                  Total
                </span>
                <span className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-100">
                  {formatCurrency(totalPrice)}
                </span>
              </div>
            </div>

            <Link
              href="/checkout"
              className="w-full py-4 bg-[var(--sf-btn-bg)] hover:bg-[var(--sf-btn-hover)] dark:bg-white dark:hover:bg-zinc-200 text-[var(--sf-btn-text)] dark:text-zinc-950 rounded-lg text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2 shadow-lg transition"
            >
              Proceed to Secure Checkout <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

