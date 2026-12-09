import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import connectToDatabase from "@/lib/db";
import Order from "@/models/Order";
import { formatCurrency, formatDate } from "@/lib/utils";
import Link from "next/link";
import { Printer, Package, ArrowRight, MapPin, Calendar } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AccountOrdersPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return (
      <div className="sf-container py-20 text-center">
        <p className="text-sm">Please log in to view orders.</p>
      </div>
    );
  }

  await connectToDatabase();
  const userId = (session.user as any).id;

  const orders = await Order.find({ user: userId }).sort({ createdAt: -1 }).lean();

  return (
    <div className="sf-container py-7 space-y-6">
      <div className="border-b border-zinc-200 dark:border-zinc-800 pb-4 flex flex-wrap justify-between items-end gap-3">
        <div>
          <Link
            href="/account"
            className="text-xs text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 uppercase font-semibold inline-block mb-1"
          >
            &larr; Back to Account
          </Link>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold uppercase tracking-wider text-zinc-950 dark:text-white">
            Order History &amp; Dispatch
          </h1>
        </div>
        <span className="px-3 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 text-xs text-zinc-600 dark:text-zinc-300 font-semibold">
          {orders.length} Total Order{orders.length === 1 ? "" : "s"}
        </span>
      </div>

      {orders.length === 0 ? (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-10 text-center space-y-3">
          <div className="w-14 h-14 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center mx-auto text-zinc-400">
            <Package className="w-7 h-7" />
          </div>
          <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
            No orders found in your account
          </p>
          <p className="text-xs text-zinc-500">
            When you purchase retail garments or place commercial bulk runs, they will appear here.
          </p>
          <Link
            href="/shop"
            className="inline-block px-6 py-2.5 bg-zinc-950 text-white rounded-lg text-xs font-bold uppercase tracking-wider"
          >
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {orders.map((ord: any) => {
            const totalUnits = (ord.items || []).reduce(
              (sum: number, it: any) => sum + (it.quantity || 1),
              0
            );
            const previewItems = (ord.items || []).slice(0, 2);
            const extraCount = Math.max(0, (ord.items || []).length - 2);

            return (
              <div
                key={String(ord._id)}
                className="group bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-zinc-400 dark:hover:border-zinc-700 hover:shadow-sm transition-all"
              >
                {/* Top Header */}
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/account/orders/${ord._id}`}
                      className="font-mono font-bold text-sm text-zinc-900 dark:text-zinc-100 hover:text-amber-700 dark:hover:text-amber-400 transition"
                    >
                      #{ord.orderNumber}
                    </Link>
                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <span
                        className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded ${
                          ord.orderType === "bulk"
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200"
                            : "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                        }`}
                      >
                        {ord.orderType}
                      </span>
                      <span
                        className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded ${
                          ord.orderStatus === "delivered" || ord.orderStatus === "completed"
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                            : ord.orderStatus === "cancelled" || ord.orderStatus === "failed"
                            ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                            : "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-200"
                        }`}
                      >
                        {ord.orderStatus}
                      </span>
                    </div>
                  </div>

                  {/* Date, Payment & Location */}
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-zinc-500">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {formatDate(ord.createdAt)}
                    </span>
                    <span className="uppercase font-semibold text-zinc-700 dark:text-zinc-300">
                      {ord.paymentStatus}
                    </span>
                    {ord.shippingAddress?.city && (
                      <span className="inline-flex items-center gap-1 truncate">
                        <MapPin className="w-3 h-3 shrink-0" />
                        {ord.shippingAddress.city}
                      </span>
                    )}
                  </div>

                  {/* Compact Items Preview */}
                  <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 space-y-2">
                    {previewItems.map((it: any, idx: number) => (
                      <div key={idx} className="flex items-center gap-2.5">
                        <img
                          src={it.image || "/placeholder.jpg"}
                          alt={it.title}
                          className="w-10 h-12 rounded-md object-cover bg-zinc-100 dark:bg-zinc-800 border border-zinc-200/70 dark:border-zinc-800 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                            {it.title}
                          </p>
                          <p className="text-[11px] text-zinc-500">
                            Qty: {it.quantity} &bull; {it.size} &bull; {it.color}
                          </p>
                        </div>
                      </div>
                    ))}
                    {extraCount > 0 && (
                      <p className="text-[11px] font-semibold text-zinc-500 pl-0.5">
                        +{extraCount} more item{extraCount === 1 ? "" : "s"} ({totalUnits} pcs total)
                      </p>
                    )}
                  </div>
                </div>

                {/* Card Footer */}
                <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 space-y-3">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs text-zinc-500">
                      Total ({totalUnits} pc{totalUnits === 1 ? "" : "s"})
                    </span>
                    <div className="text-right">
                      <span className="font-mono text-base font-extrabold text-zinc-950 dark:text-white">
                        {formatCurrency(ord.totalPrice)}
                      </span>
                      {ord.orderType === "bulk" && ord.advancePaid > 0 && (
                        <p className="text-[10px] font-semibold text-amber-700 dark:text-amber-400">
                          Adv: {formatCurrency(ord.advancePaid)} · Due: {formatCurrency(ord.dueBalance)}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Link
                      href={`/account/orders/${ord._id}`}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-zinc-950 hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 text-white rounded-lg text-xs font-bold uppercase tracking-wider transition"
                    >
                      View Details
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    <a
                      href={`/api/pdf/invoice/${ord._id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Download Invoice PDF"
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg text-xs font-semibold text-zinc-700 dark:text-zinc-300 transition"
                    >
                      <Printer className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
