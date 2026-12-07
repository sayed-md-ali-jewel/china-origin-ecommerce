"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  Search,
  Package,
  Truck,
  CheckCircle2,
  Clock,
  AlertCircle,
  Loader2,
  ShieldCheck,
  Phone,
  MapPin,
  Calendar,
  Layers,
} from "lucide-react";
import { toast } from "sonner";

export default function OrderTrackingPage() {
  const [queryInput, setQueryInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [order, setOrder] = useState<any>(null);
  const [searched, setSearched] = useState(false);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!queryInput.trim()) {
      toast.error("Please enter an Order ID or Phone Number");
      return;
    }

    setIsLoading(true);
    setSearched(true);

    try {
      const res = await fetch(`/api/orders/track?query=${encodeURIComponent(queryInput.trim())}`);
      const data = await res.json();

      if (!res.ok) {
        setOrder(null);
        toast.error(data.error || "Order not found");
        return;
      }

      setOrder(data);
      toast.success("Order record located!");
    } catch {
      setOrder(null);
      toast.error("Failed to connect to tracking service");
    } finally {
      setIsLoading(false);
    }
  };

  const getStepStatus = (stepIndex: number, orderStatus: string) => {
    const statuses = ["pending", "processing", "shipped", "delivered"];
    const currentIdx = statuses.indexOf(orderStatus.toLowerCase());
    if (orderStatus.toLowerCase() === "cancelled") return "cancelled";
    if (currentIdx >= stepIndex) return "completed";
    return "upcoming";
  };

  return (
    <div className="sf-container py-12 space-y-10">
      {/* Page Header */}
      <div className="text-center space-y-2">
        <span className="text-xs font-bold uppercase tracking-widest text-amber-600">
          Live Logistics Status
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold uppercase tracking-wider text-zinc-950 dark:text-white">
          Track Your Consignment
        </h1>
        <p className="text-xs sm:text-sm text-zinc-500 max-w-lg mx-auto">
          Enter your Order Number (e.g. AUR-2026-...) or recipient Phone Number to view live dispatch timeline and courier details.
        </p>
      </div>

      {/* Search Bar Form */}
      <form
        onSubmit={handleTrack}
        className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 sm:p-6 shadow-sm flex flex-col sm:flex-row gap-3 items-center"
      >
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={queryInput}
            onChange={(e) => setQueryInput(e.target.value)}
            placeholder="Enter Order ID or 11-digit Phone Number..."
            className="w-full pl-10 pr-4 py-3 text-xs sm:text-sm bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium"
            required
          />
        </div>
        <button
          type="submit"
          disabled={isLoading}
          className="w-full sm:w-auto px-8 py-3.5 bg-zinc-950 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-zinc-950 rounded-xl text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2 shadow transition"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> Locating...
            </>
          ) : (
            <>
              <Truck className="w-4 h-4" /> Track Consignment
            </>
          )}
        </button>
      </form>

      {/* Order Details Result */}
      {order && (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 sm:p-8 space-y-8 shadow-sm">
          {/* Order Header Summary */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-100 dark:border-zinc-800">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-zinc-400 font-mono uppercase">
                  Order #{order.orderNumber}
                </span>
                <span
                  className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                    order.orderStatus === "delivered"
                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                      : order.orderStatus === "cancelled"
                      ? "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300"
                      : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                  }`}
                >
                  {order.orderStatus}
                </span>
              </div>
              <h2 className="text-xl font-bold text-zinc-950 dark:text-white mt-1">
                Estimated Delivery: Inside 2-3 Business Days
              </h2>
              <p className="text-xs text-zinc-400">Placed on {formatDate(order.createdAt)}</p>
            </div>

            <div className="text-right">
              <span className="text-xs text-zinc-400 block uppercase">Total Payable</span>
              <span className="text-2xl font-extrabold text-zinc-950 dark:text-white">
                {formatCurrency(order.totalPrice)}
              </span>
              <span className="text-[11px] text-zinc-500 block">
                Payment: {order.paymentMethod?.toUpperCase()} &bull; {order.paymentStatus}
              </span>
            </div>
          </div>

          {/* Stepper Timeline */}
          <div className="py-4">
            <div className="grid grid-cols-4 gap-2 text-center">
              {[
                { title: "Order Confirmed", icon: CheckCircle2 },
                { title: "Production / Pack", icon: Package },
                { title: "Out for Delivery", icon: Truck },
                { title: "Delivered", icon: ShieldCheck },
              ].map((step, idx) => {
                const status = getStepStatus(idx, order.orderStatus);
                const Icon = step.icon;
                const isComplete = status === "completed";

                return (
                  <div key={step.title} className="flex flex-col items-center space-y-2">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                        isComplete
                          ? "bg-emerald-600 text-white shadow-md"
                          : "bg-zinc-100 dark:bg-zinc-800 text-zinc-400"
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <span
                      className={`text-xs font-semibold ${
                        isComplete ? "text-zinc-900 dark:text-white" : "text-zinc-400"
                      }`}
                    >
                      {step.title}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Items & Shipping Breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4 border-t border-zinc-100 dark:border-zinc-800">
            {/* Items */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                Package Contents ({order.items?.length} line items)
              </h3>
              <div className="space-y-3 max-h-60 overflow-y-auto pr-2">
                {order.items?.map((it: any, i: number) => (
                  <div key={i} className="flex items-center gap-3 text-xs">
                    <div className="relative w-12 h-16 rounded overflow-hidden bg-zinc-100 flex-shrink-0 border">
                      <Image
                        src={it.image || "/placeholder.jpg"}
                        alt={it.title}
                        fill
                        className="object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                        {it.title}
                      </p>
                      <p className="text-[11px] text-zinc-400">
                        {it.quantity}x &bull; {it.size} / {it.color}
                        {it.sku && <span className="font-mono ml-1.5">[{it.sku}]</span>}
                      </p>
                    </div>
                    <span className="font-bold">{formatCurrency((it.unitPrice || it.price) * it.quantity)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Recipient Credentials */}
            <div className="space-y-3 text-xs">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                Delivery Destination
              </h3>
              <div className="p-4 bg-zinc-50 dark:bg-zinc-800/50 rounded-xl space-y-2 border border-zinc-100 dark:border-zinc-800">
                <p className="font-bold text-zinc-900 dark:text-zinc-100 text-sm">
                  {order.customerName}
                </p>
                <p className="text-zinc-600 dark:text-zinc-400 flex items-start gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-amber-600 flex-shrink-0 mt-0.5" />
                  <span>
                    {order.shippingAddress?.street}, {order.shippingAddress?.city},{" "}
                    {order.shippingAddress?.postalCode}
                  </span>
                </p>
                {order.customerPhone && (
                  <p className="text-zinc-600 dark:text-zinc-400 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-amber-600" />
                    <span>{order.customerPhone}</span>
                  </p>
                )}
                {order.notes && (
                  <p className="text-[11px] text-zinc-500 italic pt-1 border-t border-zinc-200 dark:border-zinc-700">
                    Notes: {order.notes}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {searched && !order && !isLoading && (
        <div className="bg-zinc-50 dark:bg-zinc-900 rounded-2xl p-8 text-center space-y-2 border border-zinc-200 dark:border-zinc-800">
          <AlertCircle className="w-8 h-8 text-zinc-400 mx-auto" />
          <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
            No Consignment Record Found
          </h3>
          <p className="text-xs text-zinc-500 max-w-sm mx-auto">
            Please ensure you have entered the correct Order ID from your confirmation SMS or email, or the exact recipient phone number used during checkout.
          </p>
        </div>
      )}
    </div>
  );
}

