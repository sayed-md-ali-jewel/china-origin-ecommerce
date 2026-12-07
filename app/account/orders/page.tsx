import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import connectToDatabase from "@/lib/db";
import Order from "@/models/Order";
import { formatCurrency, formatDate } from "@/lib/utils";
import Link from "next/link";
import { Printer, Package, ArrowRight, Layers } from "lucide-react";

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
    <div className="sf-container py-7 space-y-5">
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
        <div className="space-y-3.5">
          {orders.map((ord: any) => (
            <div
              key={ord._id}
              className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden"
            >
              {/* Compact Order Header */}
              <div className="px-4 py-3 bg-zinc-50/70 dark:bg-zinc-950/50 border-b border-zinc-100 dark:border-zinc-800 flex flex-wrap justify-between items-center gap-3">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-sm text-zinc-900 dark:text-zinc-100">
                      #{ord.orderNumber}
                    </span>
                    <span
                      className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded ${
                        ord.orderType === "bulk"
                          ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200"
                          : "bg-zinc-200/70 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-300"
                      }`}
                    >
                      {ord.orderType}
                    </span>
                    <span
                      className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded ${
                        ord.orderStatus === "delivered"
                          ? "bg-emerald-100 text-emerald-800"
                          : ord.orderStatus === "cancelled"
                          ? "bg-rose-100 text-rose-800"
                          : "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-200"
                      }`}
                    >
                      {ord.orderStatus}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-500">
                    Placed on {formatDate(ord.createdAt)} &bull; Payment:{" "}
                    <span className="uppercase font-semibold text-zinc-700 dark:text-zinc-300">
                      {ord.paymentStatus}
                    </span>
                    {ord.shippingAddress?.city && (
                      <>
                        {" "}
                        &bull; {ord.shippingAddress.city}, {ord.shippingAddress.country}
                      </>
                    )}
                  </p>
                </div>

                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-sm font-extrabold text-zinc-900 dark:text-zinc-100 mr-1">
                    {formatCurrency(ord.totalPrice)}
                  </span>
                  <a
                    href={`/api/pdf/invoice/${ord._id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg text-[11px] font-semibold uppercase tracking-wider transition text-zinc-700 dark:text-zinc-300"
                  >
                    <Printer className="w-3.5 h-3.5" /> Invoice PDF
                  </a>
                </div>
              </div>

              {/* Full-width Compact Items List */}
              <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {ord.items.map((it: any, idx: number) => (
                  <div
                    key={idx}
                    className="px-4 py-2.5 flex items-center justify-between gap-4 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                        {it.title}
                      </p>
                      <p className="text-[11px] text-zinc-500">
                        Qty: <span className="font-semibold text-zinc-700 dark:text-zinc-300">{it.quantity}</span> &bull; Size:{" "}
                        <span className="font-semibold text-zinc-700 dark:text-zinc-300">{it.size}</span> &bull; Color:{" "}
                        <span className="font-semibold text-zinc-700 dark:text-zinc-300">{it.color}</span>
                      </p>
                    </div>
                    <div className="text-right shrink-0 font-mono">
                      <p className="font-bold text-zinc-900 dark:text-zinc-100">
                        {formatCurrency(it.price * it.quantity)}
                      </p>
                      <p className="text-[10.5px] text-zinc-400">
                        {formatCurrency(it.price)} / pc
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {ord.orderType === "bulk" && ord.advancePaid > 0 && (
                <div className="px-4 py-2 bg-amber-50/70 dark:bg-amber-950/20 border-t border-amber-200/60 dark:border-amber-900/40 flex justify-end text-xs">
                  <span className="text-amber-700 dark:text-amber-400 font-bold">
                    Advance: {formatCurrency(ord.advancePaid)} (Due: {formatCurrency(ord.dueBalance)})
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

