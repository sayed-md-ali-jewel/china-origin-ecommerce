"use client";

import { useCartStore } from "@/store/useCartStore";
import { groupCartItems } from "@/lib/cartGrouping";
import { formatCurrency } from "@/lib/utils";
import { useSiteSettings } from "@/components/layout/StorefrontShell";
import { ShoppingBag, X, Plus, Minus, ArrowRight, Trash2, Sparkles } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";

export default function CartDrawer() {
  const {
    items,
    isCartDrawerOpen,
    toggleCartDrawer,
    updateQuantity,
    removeItem,
    updateComboQuantity,
    removeCombo,
    getSubtotal,
    getItemCount,
  } = useCartStore();

  const siteSettings = useSiteSettings();
  const freeThreshold = siteSettings.shipping?.freeShippingThreshold ?? 2500;
  const subtotal = getSubtotal();
  const itemCount = getItemCount();

  return (
    <AnimatePresence>
      {isCartDrawerOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
            onClick={() => toggleCartDrawer(false)}
          />

          <div className="fixed inset-y-0 right-0 max-w-full flex pl-4 sm:pl-10">
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="w-screen max-w-md bg-white dark:bg-zinc-950 shadow-2xl flex flex-col"
            >
              {/* Header */}
              <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-zinc-900 dark:text-zinc-100" />
                  <h2 className="text-lg font-semibold tracking-wide uppercase">
                    Your Shopping Bag ({itemCount})
                  </h2>
                </div>
                <button
                  onClick={() => toggleCartDrawer(false)}
                  className="p-2 text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
                  aria-label="Close cart"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Items List */}
              <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-4">
                {items.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-4 text-zinc-500">
                    <div className="w-16 h-16 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-400">
                      <ShoppingBag className="w-8 h-8" />
                    </div>
                    <div>
                      <p className="text-base font-medium text-zinc-800 dark:text-zinc-200">
                        Your bag is currently empty
                      </p>
                      <p className="text-sm mt-1">
                        Explore our latest fashion collections or bulk wholesale offerings.
                      </p>
                    </div>
                    <Link
                      href="/shop"
                      onClick={() => toggleCartDrawer(false)}
                      className="px-6 py-2.5 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 text-xs uppercase tracking-widest font-medium rounded hover:bg-zinc-800 transition"
                    >
                      Start Shopping
                    </Link>
                  </div>
                ) : (
                  groupCartItems(items).map((entry) => {
                    if (entry.type === "combo") {
                      return (
                        <div
                          key={entry.key}
                          style={{
                            borderColor:
                              "color-mix(in srgb, var(--sf-accent) 32%, var(--sf-border))",
                            backgroundColor:
                              "color-mix(in srgb, var(--sf-accent) 6%, var(--sf-surface-bg))",
                          }}
                          className="rounded-xl border p-3.5 space-y-3"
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
                                <Sparkles className="w-3 h-3" />
                                Combo ({entry.items.length} items)
                              </span>
                              {entry.discountPercent > 0 && (
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[var(--sf-accent)] text-white">
                                  -{entry.discountPercent}%
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => removeCombo(entry.bundleId)}
                              className="text-zinc-400 hover:text-red-500 transition p-0.5"
                              title="Remove combo"
                              aria-label="Remove combo"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="space-y-2.5">
                            {entry.items.map((item) => (
                              <div
                                key={`${item.productId}-${item.size}-${item.color}`}
                                className="flex items-center gap-3"
                              >
                                <div className="relative w-12 h-14 bg-zinc-100 dark:bg-zinc-900 rounded overflow-hidden flex-shrink-0">
                                  <Image
                                    src={item.image}
                                    alt={item.title}
                                    fill
                                    className="object-cover"
                                    sizes="48px"
                                  />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <h4 className="text-xs font-medium line-clamp-1 text-zinc-900 dark:text-zinc-100">
                                    {item.title}
                                  </h4>
                                  <p className="text-[11px] text-zinc-500">
                                    {item.size} &bull; {item.color} &bull;{" "}
                                    <span className="font-semibold text-zinc-700 dark:text-zinc-300">
                                      Qty: {item.quantity}
                                    </span>
                                  </p>
                                </div>
                                <div className="text-right shrink-0">
                                  <span className="text-xs font-semibold tabular-nums text-zinc-800 dark:text-zinc-200 block">
                                    {formatCurrency(item.activePrice * item.quantity)}
                                  </span>
                                  {item.quantity > 1 && (
                                    <span className="text-[10px] text-zinc-400 tabular-nums">
                                      {formatCurrency(item.activePrice)} &times; {item.quantity}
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
                            <div className="flex items-center border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 rounded">
                              <button
                                type="button"
                                onClick={() => updateComboQuantity(entry.bundleId, -1)}
                                className="p-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300"
                                aria-label="Decrease combo quantity"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="w-8 text-center text-xs font-semibold tabular-nums">
                                {entry.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateComboQuantity(entry.bundleId, 1)}
                                className="p-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300"
                                aria-label="Increase combo quantity"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                            <div className="text-right">
                              <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100 tabular-nums">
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
                      className="flex gap-4 pb-4 border-b border-zinc-100 dark:border-zinc-800"
                    >
                      <div className="relative w-20 h-24 bg-zinc-100 dark:bg-zinc-900 rounded overflow-hidden flex-shrink-0">
                        <Image
                          src={item.image}
                          alt={item.title}
                          fill
                          className="object-cover"
                          sizes="80px"
                        />
                      </div>
                      <div className="flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex justify-between items-start">
                            <h3 className="text-sm font-medium line-clamp-1 text-zinc-900 dark:text-zinc-100">
                              {item.title}
                            </h3>
                            <button
                              onClick={() => removeItem(item.productId, item.size, item.color)}
                              className="text-zinc-400 hover:text-red-500 transition ml-2"
                              title="Remove item"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          <p className="text-xs text-zinc-500 mt-0.5">
                            Size: <span className="font-semibold">{item.size}</span> &bull; Color:{" "}
                            <span className="font-semibold">{item.color}</span>
                          </p>
                          {item.isBulkAvailable && item.activePrice < item.basePrice && (
                            <span className="inline-block mt-1 text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-200 rounded">
                              Volume Tier Applied
                            </span>
                          )}
                        </div>

                        <div className="flex items-center justify-between mt-3">
                          <div className="flex items-center border border-zinc-200 dark:border-zinc-700 rounded">
                            <button
                              onClick={() =>
                                updateQuantity(
                                  item.productId,
                                  item.size,
                                  item.color,
                                  item.quantity - 1
                                )
                              }
                              className="p-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-8 text-center text-xs font-medium">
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
                              className="p-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                              {formatCurrency(item.activePrice * item.quantity)}
                            </p>
                            {item.quantity > 1 && (
                              <p className="text-[11px] text-zinc-400">
                                {formatCurrency(item.activePrice)} each
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                    );
                  })
                )}
              </div>

              {/* Footer */}
              {items.length > 0 && (
                <div className="px-6 py-5 border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 space-y-3">
                  {/* Free Delivery Progress Bar */}
                  {freeThreshold > 0 && (
                    <div className="p-3 bg-[var(--sf-surface-bg)] dark:bg-zinc-800 rounded-lg border border-[var(--sf-border)] dark:border-zinc-700 space-y-1.5">
                      <div className="flex justify-between items-center text-xs font-semibold">
                        <span>
                          {subtotal >= freeThreshold
                            ? "🎉 You unlocked Free Express Shipping!"
                            : `Add ${formatCurrency(freeThreshold - subtotal)} more for Free Shipping`}
                        </span>
                        <span className="text-[var(--sf-accent)] font-bold">
                          {Math.min(100, Math.round((subtotal / freeThreshold) * 100))}%
                        </span>
                      </div>
                      <div className="w-full bg-zinc-100 dark:bg-zinc-700 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-[var(--sf-accent)] h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${Math.min(100, Math.round((subtotal / freeThreshold) * 100))}%`,
                          }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex justify-between text-sm">
                    <span className="text-zinc-500">Subtotal</span>
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {formatCurrency(subtotal)}
                    </span>
                  </div>

                  <div className="pt-2 grid grid-cols-2 gap-2">
                    <Link
                      href="/cart"
                      onClick={() => toggleCartDrawer(false)}
                      className="w-full py-3 text-center border border-[var(--sf-border)] dark:border-zinc-700 text-[var(--sf-title)] dark:text-zinc-100 rounded text-xs font-semibold uppercase tracking-wider hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
                    >
                      View Cart
                    </Link>
                    <Link
                      href="/checkout"
                      onClick={() => toggleCartDrawer(false)}
                      className="w-full py-3 text-center bg-[var(--sf-btn-bg)] hover:bg-[var(--sf-btn-hover)] dark:bg-white text-[var(--sf-btn-text)] dark:text-zinc-900 rounded text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2 transition"
                    >
                      Checkout <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
}

