import { getServerSession } from "next-auth/next";
import mongoose from "mongoose";
import Link from "next/link";
import { authOptions } from "@/lib/auth";
import connectToDatabase from "@/lib/db";
import Order from "@/models/Order";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  Printer,
  Package,
  MapPin,
  CreditCard,
  Truck,
  CheckCircle2,
  XCircle,
  Calendar,
  Phone,
  Mail,
  FileText,
} from "lucide-react";

export const dynamic = "force-dynamic";

interface PageProps {
  params: { id: string };
}

const STATUS_STEPS = [
  { key: "pending", label: "Pending" },
  { key: "confirmed", label: "Confirmed" },
  { key: "processing", label: "Processing" },
  { key: "packed", label: "Packed" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
];

export default async function SingleOrderDetailsPage({ params }: PageProps) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return (
      <div className="sf-container py-20 text-center space-y-3">
        <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
          Please log in to view order details.
        </p>
        <Link
          href="/login"
          className="inline-block px-5 py-2.5 bg-zinc-950 text-white rounded-lg text-xs font-bold uppercase tracking-wider"
        >
          Log In
        </Link>
      </div>
    );
  }

  await connectToDatabase();
  const userId = (session.user as any).id;
  const userRole = (session.user as any).role;
  const isStaff = ["admin", "manager", "sales_staff"].includes(userRole);

  const query: any = mongoose.Types.ObjectId.isValid(params.id)
    ? { _id: params.id }
    : { orderNumber: params.id };

  const order: any = await Order.findOne(query).lean();

  if (!order) {
    return (
      <div className="sf-container py-20 text-center space-y-3">
        <Package className="w-10 h-10 mx-auto text-zinc-400" />
        <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
          Order not found
        </p>
        <Link
          href="/account/orders"
          className="inline-block px-5 py-2 bg-zinc-950 text-white rounded-lg text-xs font-bold uppercase tracking-wider"
        >
          Back to Orders
        </Link>
      </div>
    );
  }

  const isOwner = order.user && String(order.user) === String(userId);
  if (!isOwner && !isStaff) {
    return (
      <div className="sf-container py-20 text-center space-y-3">
        <p className="text-sm font-semibold text-rose-600">
          You do not have permission to view this order.
        </p>
        <Link
          href="/account/orders"
          className="inline-block px-5 py-2 bg-zinc-950 text-white rounded-lg text-xs font-bold uppercase tracking-wider"
        >
          Back to Orders
        </Link>
      </div>
    );
  }

  const isCancelledOrFailed =
    order.orderStatus === "cancelled" || order.orderStatus === "failed";
  const normalizedStatus =
    order.orderStatus === "completed" ? "delivered" : order.orderStatus;
  const currentStepIndex = STATUS_STEPS.findIndex((s) => s.key === normalizedStatus);
  const totalUnits = (order.items || []).reduce(
    (sum: number, it: any) => sum + (it.quantity || 1),
    0
  );

  return (
    <div className="sf-container py-7 space-y-6">
      {/* Top Header */}
      <div className="border-b border-zinc-200 dark:border-zinc-800 pb-4 flex flex-wrap justify-between items-end gap-4">
        <div className="space-y-1.5">
          <Link
            href="/account/orders"
            className="text-xs text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 uppercase font-semibold inline-block"
          >
            &larr; Back to Orders
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-mono text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-white">
              #{order.orderNumber}
            </h1>
            <span
              className={`text-[11px] uppercase font-bold px-2.5 py-0.5 rounded ${
                order.orderType === "bulk"
                  ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200"
                  : "bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-300"
              }`}
            >
              {order.orderType}
            </span>
            <span
              className={`text-[11px] uppercase font-bold px-2.5 py-0.5 rounded ${
                order.orderStatus === "delivered" || order.orderStatus === "completed"
                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                  : isCancelledOrFailed
                  ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                  : "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-200"
              }`}
            >
              {order.orderStatus}
            </span>
          </div>
          <p className="text-xs text-zinc-500 flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              Placed on {formatDate(order.createdAt)}
            </span>
            {order.invoiceNumber && (
              <span className="inline-flex items-center gap-1 font-mono">
                <FileText className="w-3.5 h-3.5" />
                Invoice: {order.invoiceNumber}
              </span>
            )}
          </p>
        </div>

        <a
          href={`/api/pdf/invoice/${order._id}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2.5 border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg text-xs font-bold uppercase tracking-wider transition text-zinc-800 dark:text-zinc-200"
        >
          <Printer className="w-4 h-4" /> Download Invoice PDF
        </a>
      </div>

      {/* Order Status Tracker */}
      {isCancelledOrFailed ? (
        <div className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 p-4 flex items-start gap-3">
          <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="text-sm font-bold text-rose-900 dark:text-rose-200 uppercase tracking-wide">
              Order {order.orderStatus}
            </p>
            {order.cancellationReason && (
              <p className="text-xs text-rose-700 dark:text-rose-300">
                Reason: {order.cancellationReason}
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5">
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
            {STATUS_STEPS.map((step, index) => {
              const completed = currentStepIndex >= index;
              const isCurrent = currentStepIndex === index;
              return (
                <div
                  key={step.key}
                  className={`flex items-center gap-2 p-2.5 rounded-lg border ${
                    isCurrent
                      ? "border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-zinc-950"
                      : completed
                      ? "border-emerald-200 bg-emerald-50/70 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300"
                      : "border-zinc-100 bg-zinc-50/50 text-zinc-400 dark:border-zinc-800 dark:bg-zinc-950/40"
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span className="text-xs font-bold uppercase tracking-wider truncate">
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Order Items (Full Width — no vertical mismatch gap) */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <Package className="w-4 h-4 text-zinc-500" />
            Order Items ({order.items?.length || 0} &bull; {totalUnits} pcs)
          </h2>
        </div>

        <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {(order.items || []).map((it: any, idx: number) => (
            <div
              key={idx}
              className="p-4 sm:p-5 flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-4 min-w-0">
                <img
                  src={it.image || "/placeholder.jpg"}
                  alt={it.title}
                  className="w-16 h-20 rounded-lg object-cover bg-zinc-100 dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-800 shrink-0"
                />
                <div className="min-w-0 space-y-1">
                  {it.slug ? (
                    <Link
                      href={`/products/${it.slug}`}
                      className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 hover:text-amber-700 dark:hover:text-amber-400 transition line-clamp-1"
                    >
                      {it.title}
                    </Link>
                  ) : (
                    <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 line-clamp-1">
                      {it.title}
                    </p>
                  )}
                  <p className="text-xs text-zinc-500">
                    Size: <span className="font-semibold text-zinc-700 dark:text-zinc-300">{it.size}</span>{" "}
                    &bull; Color:{" "}
                    <span className="font-semibold text-zinc-700 dark:text-zinc-300">{it.color}</span>{" "}
                    &bull; Qty:{" "}
                    <span className="font-semibold text-zinc-700 dark:text-zinc-300">{it.quantity}</span>
                  </p>
                  {it.sku && (
                    <p className="text-[11px] font-mono text-zinc-400">
                      SKU: {it.sku}
                    </p>
                  )}
                </div>
              </div>

              <div className="text-right font-mono shrink-0">
                <p className="text-sm font-bold text-zinc-950 dark:text-white">
                  {formatCurrency(it.price * it.quantity)}
                </p>
                <p className="text-[11px] text-zinc-400">
                  {formatCurrency(it.price)} / pc
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Equal-Height Bottom Info Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
        {/* Card 1: Shipping Address */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-100 flex items-center gap-2 pb-2.5 border-b border-zinc-100 dark:border-zinc-800">
              <MapPin className="w-4 h-4 text-zinc-500" />
              Shipping Address
            </h2>

            <div className="text-xs text-zinc-600 dark:text-zinc-300 space-y-1.5">
              <p className="font-bold text-zinc-900 dark:text-zinc-100">
                {order.shippingAddress?.fullName || order.customerName}
              </p>
              {order.shippingAddress?.companyName && (
                <p className="text-zinc-500">{order.shippingAddress.companyName}</p>
              )}
              <p>{order.shippingAddress?.street}</p>
              <p>
                {order.shippingAddress?.city}
                {order.shippingAddress?.state ? `, ${order.shippingAddress.state}` : ""}
                {order.shippingAddress?.postalCode ? ` - ${order.shippingAddress.postalCode}` : ""}
              </p>
              <p>{order.shippingAddress?.country || "Bangladesh"}</p>
            </div>
          </div>

          <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 space-y-1 text-xs text-zinc-500">
            {(order.shippingAddress?.phone || order.customerPhone) && (
              <p className="flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 shrink-0" />
                {order.shippingAddress?.phone || order.customerPhone}
              </p>
            )}
            {order.customerEmail && (
              <p className="flex items-center gap-1.5 truncate">
                <Mail className="w-3.5 h-3.5 shrink-0" />
                {order.customerEmail}
              </p>
            )}
          </div>
        </div>

        {/* Card 2: Delivery & Courier Tracking */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-100 flex items-center gap-2 pb-2.5 border-b border-zinc-100 dark:border-zinc-800">
              <Truck className="w-4 h-4 text-zinc-500" />
              Delivery &amp; Dispatch
            </h2>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-zinc-500">Shipping Method</span>
                <span className="font-semibold text-zinc-900 dark:text-zinc-100 text-right">
                  {order.shippingMethod || "Standard Delivery"}
                </span>
              </div>

              {order.courierProvider ? (
                <>
                  <div className="flex justify-between gap-2">
                    <span className="text-zinc-500">Courier</span>
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100 capitalize">
                      {order.courierProvider}
                    </span>
                  </div>
                  {order.courierTrackingCode && (
                    <div className="flex justify-between gap-2">
                      <span className="text-zinc-500">Tracking Code</span>
                      <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                        {order.courierTrackingCode}
                      </span>
                    </div>
                  )}
                  {order.courierStatus && (
                    <div className="flex justify-between gap-2">
                      <span className="text-zinc-500">Courier Status</span>
                      <span className="font-semibold text-zinc-900 dark:text-zinc-100 capitalize">
                        {order.courierStatus}
                      </span>
                    </div>
                  )}
                </>
              ) : (
                <p className="text-[11px] text-zinc-400">
                  Courier tracking details will appear here once your parcel is dispatched.
                </p>
              )}

              {(order.notes || order.deliveryInstructions) && (
                <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 text-[11px] text-zinc-500 space-y-1">
                  <p className="font-semibold text-zinc-700 dark:text-zinc-300">Delivery Note:</p>
                  <p>{order.deliveryInstructions || order.notes}</p>
                </div>
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800">
            <Link
              href={`/track-order?order=${encodeURIComponent(order.orderNumber)}`}
              className="text-xs font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-100 hover:text-amber-700 dark:hover:text-amber-400 transition"
            >
              Track Order Status &rarr;
            </Link>
          </div>
        </div>

        {/* Card 3: Payment Summary */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 flex flex-col justify-between space-y-4 md:col-span-2 lg:col-span-1">
          <div className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-100 pb-2.5 border-b border-zinc-100 dark:border-zinc-800">
              Payment Summary
            </h2>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                <span>Subtotal</span>
                <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                  {formatCurrency(order.subtotal)}
                </span>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                  <span>
                    Discount {order.couponCode ? `(${order.couponCode})` : ""}
                  </span>
                  <span className="font-mono font-semibold">
                    -{formatCurrency(order.discountAmount)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                <span>Shipping</span>
                <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                  {order.shippingFee > 0 ? formatCurrency(order.shippingFee) : "Free"}
                </span>
              </div>
              {order.taxAmount > 0 && (
                <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                  <span>Tax</span>
                  <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                    {formatCurrency(order.taxAmount)}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-3 pt-3 border-t border-zinc-100 dark:border-zinc-800">
            <div className="flex justify-between items-baseline">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">
                Total
              </span>
              <span className="font-mono text-xl font-extrabold text-zinc-950 dark:text-white">
                {formatCurrency(order.totalPrice)}
              </span>
            </div>

            {order.orderType === "bulk" && (order.advancePaid > 0 || order.dueBalance > 0) && (
              <div className="p-2.5 rounded-lg bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900/50 space-y-1 text-xs">
                <div className="flex justify-between font-semibold text-amber-800 dark:text-amber-300">
                  <span>Advance Paid</span>
                  <span className="font-mono">{formatCurrency(order.advancePaid || 0)}</span>
                </div>
                <div className="flex justify-between font-bold text-amber-900 dark:text-amber-200">
                  <span>Due Balance</span>
                  <span className="font-mono">{formatCurrency(order.dueBalance || 0)}</span>
                </div>
              </div>
            )}

            <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 text-zinc-500">
                <CreditCard className="w-3.5 h-3.5" />
                <span className="uppercase font-semibold">{order.paymentMethod?.replace("_", " ")}</span>
              </span>
              <span
                className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded ${
                  order.paymentStatus === "paid"
                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                    : "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                }`}
              >
                {order.paymentStatus}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
