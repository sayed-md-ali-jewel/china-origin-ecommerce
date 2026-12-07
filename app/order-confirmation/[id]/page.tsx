import Link from "next/link";
import { notFound } from "next/navigation";
import connectToDatabase from "@/lib/db";
import Order from "@/models/Order";
import { formatDate } from "@/lib/utils";
import { formatBDT } from "@/components/products/pdp/formatBDT";
import { ClearCartOnSuccess } from "@/components/checkout/ClearCartOnSuccess";
import {
  CheckCircle2,
  Printer,
  Package,
  ArrowRight,
  Truck,
  Building,
  CreditCard,
  UserPlus,
} from "lucide-react";

interface Props {
  params: { id: string };
  searchParams: { [key: string]: string | undefined };
}

export const dynamic = "force-dynamic";

export default async function OrderConfirmationPage({ params, searchParams }: Props) {
  await connectToDatabase();

  const order = await Order.findById(params.id).lean();
  if (!order) {
    notFound();
  }

  const isMock = searchParams.mock_payment === "true";
  const isSslSuccess = searchParams.payment === "sslcommerz_success";
  const isBulk = order.orderType === "bulk";

  return (
    <div className="max-w-[1000px] mx-auto px-4 md:px-8 py-12 sm:py-16 space-y-8">
      <ClearCartOnSuccess active={isSslSuccess} />
      {/* Success Hero */}
      <div className="text-center space-y-4">
        <div className="w-16 h-16 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center mx-auto shadow-sm">
          <CheckCircle2 className="w-9 h-9" />
        </div>
        <span className="text-xs font-bold uppercase tracking-widest text-amber-600 dark:text-amber-400">
          Order Received &amp; Confirmed
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-zinc-950 dark:text-white">
          Thank You, {(order.customerName || "Valued Client").split(" ")[0]}
        </h1>
        <p className="text-xs sm:text-sm text-zinc-500 max-w-lg mx-auto">
          We have registered your order with our Dhaka fulfillment hub. An official confirmation email &amp; SMS with your commercial invoice has been dispatched to{" "}
          <strong className="text-zinc-800 dark:text-zinc-200">
            {order.customerEmail || "your email address"}
          </strong>
          .
        </p>

        {isMock && (
          <div className="inline-block px-3 py-1.5 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-900 rounded-lg text-xs text-amber-800 dark:text-amber-200 font-medium">
            Test Sandbox Environment: Simulated Payment Succeeded
          </div>
        )}
      </div>

      {/* Order Meta & Invoice Card */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-5 border-b border-zinc-100 dark:border-zinc-800 gap-4">
          <div>
            <span className="text-[11px] text-zinc-400 uppercase tracking-widest block font-semibold">
              Order Reference
            </span>
            <span className="text-xl font-mono font-bold text-zinc-950 dark:text-zinc-100">
              #{order.orderNumber}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href={`/api/pdf/invoice/${order._id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-2 px-4 border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-xl text-xs font-bold uppercase tracking-wider transition text-zinc-800 dark:text-zinc-200"
            >
              <Printer className="w-4 h-4" /> Download Invoice PDF
            </a>
            <Link
              href={`/order-tracking?orderNumber=${encodeURIComponent(order.orderNumber)}`}
              className="inline-flex h-10 items-center gap-2 px-4 bg-zinc-950 hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 rounded-xl text-xs font-bold uppercase tracking-wider text-white transition"
            >
              <Truck className="w-4 h-4" /> Track Order
            </Link>
          </div>
        </div>

        {/* Key Metadata Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 text-xs">
          <div>
            <span className="text-zinc-400 uppercase tracking-wider block font-semibold mb-1">
              Date Placed
            </span>
            <span className="font-semibold text-zinc-900 dark:text-zinc-100">
              {formatDate(order.createdAt)}
            </span>
          </div>
          <div>
            <span className="text-zinc-400 uppercase tracking-wider block font-semibold mb-1">
              Order Mode
            </span>
            <span className="font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              {order.orderType}
            </span>
          </div>
          <div>
            <span className="text-zinc-400 uppercase tracking-wider block font-semibold mb-1">
              Payment Status
            </span>
            <span className="font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200">
              {order.paymentStatus}
            </span>
          </div>
          <div>
            <span className="text-zinc-400 uppercase tracking-wider block font-semibold mb-1">
              Total Value
            </span>
            <span className="font-extrabold text-sm tabular-nums text-zinc-950 dark:text-zinc-100">
              {formatBDT(order.totalPrice)}
            </span>
          </div>
        </div>

        {/* Advance vs Due Balance if Bulk */}
        {isBulk && (order.advancePaid || 0) > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs dark:border-amber-900/50 dark:bg-amber-950/30">
            <div>
              <span className="text-amber-800 dark:text-amber-300 font-semibold block">
                40% Advance Deposit
              </span>
              <span className="text-base font-bold tabular-nums text-amber-950 dark:text-white">
                {formatBDT(order.advancePaid)}
              </span>
            </div>
            <div>
              <span className="text-amber-800 dark:text-amber-300 font-semibold block">
                Remaining Balance Due Before Shipment
              </span>
              <span className="text-base font-bold tabular-nums text-amber-950 dark:text-white">
                {formatBDT((order as any).balanceDue ?? Math.max(0, (order.totalPrice || 0) - (order.advancePaid || 0)))}
              </span>
            </div>
          </div>
        )}

        {/* Shipping & Delivery Estimate */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-zinc-100 dark:border-zinc-800 text-xs">
          <div className="flex items-start gap-2.5">
            <Building className="w-4 h-4 text-zinc-400 mt-0.5 shrink-0" />
            <div>
              <p className="font-bold text-zinc-900 dark:text-zinc-100">
                Delivery Address
              </p>
              <p className="text-zinc-500 mt-0.5">
                {order.shippingAddress?.street}, {order.shippingAddress?.city}{" "}
                {order.shippingAddress?.postalCode}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <CreditCard className="w-4 h-4 text-zinc-400 mt-0.5 shrink-0" />
            <div>
              <p className="font-bold text-zinc-900 dark:text-zinc-100">
                Payment Method &amp; Dispatch
              </p>
              <p className="text-zinc-500 mt-0.5 uppercase">
                {order.paymentMethod} · Est. 24–48h Dhaka / 2–3 days Nationwide
              </p>
            </div>
          </div>
        </div>

        {/* Itemized Summary */}
        <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 space-y-2.5">
          <p className="text-xs font-bold uppercase tracking-wider text-zinc-500 flex items-center gap-1.5">
            <Package className="w-3.5 h-3.5" /> Items Ordered ({order.items?.length || 0})
          </p>
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800 text-xs">
            {(order.items || []).map((it: any, idx: number) => (
              <div key={idx} className="flex items-center justify-between py-2.5">
                <div>
                  <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                    {it.title}
                  </p>
                  <p className="text-[11px] text-zinc-500">
                    {it.color} · Size {it.size} · Qty {it.quantity}
                  </p>
                </div>
                <span className="font-bold tabular-nums text-zinc-950 dark:text-white">
                  {formatBDT((it.price || 0) * (it.quantity || 1))}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Guest Account Creation Prompt & Continue Shopping */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-2xl border border-zinc-200 bg-zinc-50/70 p-5 dark:border-zinc-800 dark:bg-zinc-900/50">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white border border-zinc-200 text-amber-600 dark:bg-zinc-950 dark:border-zinc-800">
            <UserPlus className="h-4 w-4" />
          </div>
          <div>
            <p className="text-xs font-bold text-zinc-950 dark:text-white">
              Track future orders &amp; download invoices anytime
            </p>
            <p className="text-[11px] text-zinc-500">
              Create an Aura Apparel account using {order.customerEmail}.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/register"
            className="inline-flex h-10 items-center rounded-xl border border-zinc-300 bg-white px-4 text-xs font-bold text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
          >
            Create Account
          </Link>
          <Link
            href="/shop"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-zinc-950 px-5 text-xs font-bold uppercase tracking-wider text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950"
          >
            Continue Shopping
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
