"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { IOrder } from "@/types";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  CheckCircle2,
  Clock,
  Eye,
  Package,
  Pencil,
  Phone,
  Printer,
  Search,
  ShoppingBag,
  Truck,
  Wallet,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import {
  AdminBadge,
  AdminButton,
  AdminEmptyState,
  AdminModal,
  AdminStatCard,
  AdminTableWrapper,
} from "./ui/AdminUI";
import { ModernSelect } from "@/components/ui/ModernSelect";

interface AdminOrdersClientProps {
  initialOrders: IOrder[];
}

const ORDER_STATUS_BADGE: Record<
  string,
  "warning" | "info" | "indigo" | "success" | "danger" | "neutral"
> = {
  pending: "warning",
  processing: "info",
  shipped: "indigo",
  delivered: "success",
  cancelled: "danger",
};

const PAYMENT_STATUS_BADGE: Record<
  string,
  "warning" | "info" | "success" | "danger" | "neutral"
> = {
  pending: "warning",
  partial: "info",
  paid: "success",
  failed: "danger",
  refunded: "neutral",
};

function formatMethodLabel(method?: string): string {
  if (!method) return "—";
  const map: Record<string, string> = {
    cod: "Cash on Delivery",
    sslcommerz: "SSLCommerz",
    stripe: "Stripe Card",
    bank_transfer: "Bank Transfer",
    bkash: "bKash",
    nagad: "Nagad",
    cash: "POS Cash",
    card: "POS Card",
  };
  return map[method] || method.toUpperCase();
}

export default function AdminOrdersClient({
  initialOrders,
}: AdminOrdersClientProps) {
  const [orders, setOrders] = useState<IOrder[]>(initialOrders);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<"all" | "retail" | "bulk">(
    "all",
  );
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterPayment, setFilterPayment] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "total-desc" | "total-asc">("newest");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Bulk Courier Booking State
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [bulkProvider, setBulkProvider] = useState<"steadfast" | "pathao">("steadfast");
  const [bulkSubmitting, setBulkSubmitting] = useState(false);
  const [bulkResult, setBulkResult] = useState<{
    succeeded: Array<{ orderId: string; orderNumber: string; consignmentId: string; trackingCode: string }>;
    failed: Array<{ orderId: string; error: string }>;
  } | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<IOrder | null>(null);
  const [statusModalOrder, setStatusModalOrder] = useState<IOrder | null>(null);
  const [draftPaymentStatus, setDraftPaymentStatus] =
    useState<string>("pending");
  const [draftOrderStatus, setDraftOrderStatus] = useState<string>("pending");

  const openStatusModal = (ord: IOrder) => {
    setStatusModalOrder(ord);
    setDraftPaymentStatus(ord.paymentStatus || "pending");
    setDraftOrderStatus(ord.orderStatus || "pending");
  };

  const handleUpdateStatus = async (
    orderId: string,
    orderStatus?: string,
    paymentStatus?: string,
  ) => {
    setUpdatingId(orderId);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderStatus, paymentStatus }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");

      toast.success("Order updated & notification sent");
      setOrders((prev) =>
        prev.map((o) => (o._id === orderId ? data.order : o)),
      );
      if (selectedOrder?._id === orderId) {
        setSelectedOrder(data.order);
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to update order");
    } finally {
      setUpdatingId(null);
    }
  };

  const stats = useMemo(() => {
    const total = orders.length;
    const retail = orders.filter((o) => o.orderType === "retail").length;
    const bulk = orders.filter((o) => o.orderType === "bulk").length;
    const pending = orders.filter((o) => o.orderStatus === "pending").length;
    const inTransit = orders.filter(
      (o) => o.orderStatus === "processing" || o.orderStatus === "shipped",
    ).length;
    const paidValue = orders
      .filter((o) => o.paymentStatus === "paid")
      .reduce((acc, o) => acc + Number(o.totalPrice || 0), 0);
    const totalValue = orders.reduce(
      (acc, o) => acc + Number(o.totalPrice || 0),
      0,
    );
    return { total, retail, bulk, pending, inTransit, paidValue, totalValue };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = orders.filter((o) => {
      if (filterType !== "all" && o.orderType !== filterType) return false;
      if (filterStatus !== "all" && o.orderStatus !== filterStatus)
        return false;
      if (filterPayment !== "all" && o.paymentStatus !== filterPayment)
        return false;
      if (q) {
        const hay = [
          o.orderNumber,
          o.customerName,
          o.customerEmail,
          o.customerPhone,
          o.shippingAddress?.city,
          o.shippingAddress?.state,
          o.courierTrackingCode,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return [...list].sort((a, b) => {
      if (sortBy === "oldest") {
        return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
      }
      if (sortBy === "total-desc") return Number(b.totalPrice || 0) - Number(a.totalPrice || 0);
      if (sortBy === "total-asc") return Number(a.totalPrice || 0) - Number(b.totalPrice || 0);
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    });
  }, [orders, search, filterType, filterStatus, filterPayment, sortBy]);

  return (
    <div className="space-y-5">
      {/* KPI Overview Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <AdminStatCard
          label="Total Orders"
          value={stats.total}
          subtext={`${stats.retail} Retail • ${stats.bulk} B2B Bulk`}
          icon={<ShoppingBag className="w-4 h-4" />}
          tone="indigo"
        />
        <AdminStatCard
          label="Pending Review"
          value={stats.pending}
          subtext="Awaiting confirmation or dispatch"
          icon={<Clock className="w-4 h-4" />}
          tone="amber"
        />
        <AdminStatCard
          label="In Fulfillment"
          value={stats.inTransit}
          subtext="Processing & shipped orders"
          icon={<Truck className="w-4 h-4" />}
          tone="sky"
        />
        <AdminStatCard
          label="Collected Volume"
          value={formatCurrency(stats.paidValue)}
          subtext={`Total gross: ${formatCurrency(stats.totalValue)}`}
          icon={<Wallet className="w-4 h-4" />}
          tone="emerald"
        />
      </div>

      {/* Filters & Search Bar */}
      <div className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[10px] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: "all", label: `All Orders (${stats.total})` },
              { id: "retail", label: `Retail DTC (${stats.retail})` },
              { id: "bulk", label: `B2B Bulk (${stats.bulk})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterType(tab.id as any)}
                className={`h-9 px-4 !rounded-full text-xs font-semibold transition-colors border whitespace-nowrap ${
                  filterType === tab.id
                    ? "bg-indigo-600 text-white border-indigo-600"
                    : "bg-slate-50 text-slate-600 dark:bg-zinc-800 dark:text-zinc-300 border-slate-200 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-700"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 flex-1 lg:justify-end">
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search order #, customer, phone, tracking..."
                className="w-full h-9 pl-9 pr-4 text-xs !rounded-full border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-800 dark:text-zinc-100 focus:outline-none focus:border-blue-600"
              />
            </div>

            <div className="w-full sm:w-auto shrink-0">
              <ModernSelect
                value={filterPayment}
                onChange={setFilterPayment}
                ariaLabel="Filter by payment status"
                align="right"
                className="w-full sm:w-auto"
                triggerClassName="h-9 !rounded-full px-4"
                options={[
                  { value: "all", label: "All Payments" },
                  { value: "pending", label: "Pending" },
                  { value: "partial", label: "Partial" },
                  { value: "paid", label: "Paid" },
                  { value: "failed", label: "Failed" },
                  { value: "refunded", label: "Refunded" },
                ]}
              />
            </div>

            <div className="w-full sm:w-auto shrink-0">
              <ModernSelect
                value={filterStatus}
                onChange={setFilterStatus}
                ariaLabel="Filter orders by status"
                align="right"
                className="w-full sm:w-auto"
                triggerClassName="h-9 !rounded-full px-4"
                options={[
                  { value: "all", label: "All Statuses" },
                  { value: "pending", label: "Pending" },
                  { value: "processing", label: "Processing" },
                  { value: "shipped", label: "Shipped" },
                  { value: "delivered", label: "Delivered" },
                  { value: "cancelled", label: "Cancelled" },
                ]}
              />
            </div>

            <div className="w-full sm:w-auto shrink-0">
              <ModernSelect
                value={sortBy}
                onChange={(val) => setSortBy(val as any)}
                ariaLabel="Sort orders"
                align="right"
                className="w-full sm:w-auto"
                triggerClassName="h-9 !rounded-full px-4"
                options={[
                  { value: "newest", label: "Sort: Newest (Desc)" },
                  { value: "oldest", label: "Sort: Oldest (Asc)" },
                  { value: "total-desc", label: "Amount: High to Low" },
                  { value: "total-asc", label: "Amount: Low to High" },
                ]}
              />
            </div>

            {selectedOrderIds.length > 0 && (
              <AdminButton
                size="sm"
                className="h-9 whitespace-nowrap !rounded-full px-4"
                onClick={() => {
                  setBulkResult(null);
                  setBulkModalOpen(true);
                }}
              >
                <Truck className="w-3.5 h-3.5" />
                Bulk Book ({selectedOrderIds.length})
              </AdminButton>
            )}
          </div>
        </div>
      </div>

      {/* Detailed Orders Table */}
      {filteredOrders.length === 0 ? (
        <AdminEmptyState
          icon={<ShoppingBag className="w-5 h-5" />}
          title="No orders match your filters"
          description="Try clearing the search query or switching status/channel filters."
        />
      ) : (
        <div className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[10px] overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="bg-slate-50/80 dark:bg-zinc-950/60 border-b border-slate-200 dark:border-zinc-800 text-slate-500 uppercase font-bold tracking-wider text-[10.5px]">
                <th className="py-3 px-3 w-9">
                  <input
                    type="checkbox"
                    aria-label="Select all eligible orders for courier booking"
                    checked={
                      filteredOrders.some(
                        (o) =>
                          !o.courierConsignmentId &&
                          o.orderStatus !== "cancelled" &&
                          o.orderStatus !== "delivered"
                      ) &&
                      filteredOrders
                        .filter(
                          (o) =>
                            !o.courierConsignmentId &&
                            o.orderStatus !== "cancelled" &&
                            o.orderStatus !== "delivered"
                        )
                        .every((o) => selectedOrderIds.includes(o._id))
                    }
                    onChange={(e) => {
                      const eligible = filteredOrders
                        .filter(
                          (o) =>
                            !o.courierConsignmentId &&
                            o.orderStatus !== "cancelled" &&
                            o.orderStatus !== "delivered"
                        )
                        .map((o) => o._id);
                      setSelectedOrderIds(e.target.checked ? eligible : []);
                    }}
                    className="h-3.5 w-3.5 rounded accent-indigo-600"
                  />
                </th>
                <th className="py-3 px-4">Order</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Items Summary</th>
                <th className="py-3 px-4">Payment Method</th>
                <th className="py-3 px-4">Payment Status</th>
                <th className="py-3 px-4">Fulfillment / Courier</th>
                <th className="py-3 px-4 text-right">Order Value</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
              {filteredOrders.map((ord) => {
                const totalUnits = (ord.items || []).reduce(
                  (sum, it) => sum + Number(it.quantity ?? it.qty ?? 1),
                  0,
                );
                const firstItem = ord.items?.[0];
                const extraCount = Math.max(0, (ord.items?.length || 0) - 1);

                return (
                  <tr
                    key={ord._id}
                    className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/40 transition-colors"
                  >
                    <td className="py-3.5 px-3 align-top">
                      <input
                        type="checkbox"
                        disabled={
                          Boolean(ord.courierConsignmentId) ||
                          ord.orderStatus === "cancelled" ||
                          ord.orderStatus === "delivered"
                        }
                        checked={selectedOrderIds.includes(ord._id)}
                        onChange={(e) => {
                          setSelectedOrderIds((prev) =>
                            e.target.checked
                              ? [...prev, ord._id]
                              : prev.filter((id) => id !== ord._id)
                          );
                        }}
                        className="h-3.5 w-3.5 rounded accent-indigo-600 disabled:opacity-30"
                      />
                    </td>
                    {/* 1. Order */}
                    <td className="py-3.5 px-4 align-top">
                      <Link
                        href={`/admin/orders/${ord._id}`}
                        className="font-mono font-bold text-[12.5px] text-indigo-600 dark:text-indigo-400 hover:underline block text-left"
                      >
                        #{ord.orderNumber}
                      </Link>
                      <span className="text-[11px] text-slate-400 block mt-0.5">
                        {formatDate(ord.createdAt)}
                      </span>
                    </td>

                    {/* 2. Customer */}
                    <td className="py-3.5 px-4 align-top">
                      <p className="font-semibold text-[12.5px] text-slate-900 dark:text-zinc-100">
                        {ord.customerName || "Guest Customer"}
                      </p>
                      {ord.customerPhone && (
                        <p className="text-[11.5px] text-slate-500 dark:text-zinc-400 flex items-center gap-1.5 mt-1">
                          <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                          <span>{ord.customerPhone}</span>
                        </p>
                      )}
                    </td>

                    {/* 3. Items Summary */}
                    <td className="py-3.5 px-4 align-top min-w-[220px]">
                      {firstItem ? (
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="flex items-start gap-2.5 min-w-0">
                            {firstItem.image ? (
                              <img
                                src={firstItem.image}
                                alt={firstItem.title}
                                className="w-9 h-9 rounded-[5px] object-cover border border-slate-200 dark:border-zinc-700 shrink-0"
                              />
                            ) : (
                              <div className="w-9 h-9 rounded-[5px] bg-slate-100 dark:bg-zinc-800 flex items-center justify-center shrink-0">
                                <Package className="w-4 h-4 text-slate-400" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="font-medium text-slate-900 dark:text-zinc-100 truncate max-w-[165px]">
                                {firstItem.title}
                              </p>
                              <div className="flex items-center gap-1.5 mt-1">
                                {(firstItem.colorName || firstItem.color) && (
                                  <span className="text-[11px] text-slate-500 dark:text-zinc-400 truncate max-w-[90px]">
                                    {firstItem.colorName || firstItem.color}
                                  </span>
                                )}
                                <AdminBadge variant="neutral">
                                  {totalUnits} units
                                </AdminBadge>
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(ord)}
                            title="View Product & Order Details"
                            aria-label={`View items for ${ord.orderNumber}`}
                            className="w-7 h-7 !rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 hover:border-indigo-200 text-slate-500 hover:text-indigo-600 dark:text-zinc-300 inline-flex items-center justify-center shrink-0 transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>

                    {/* 4. Payment Method */}
                    <td className="py-3.5 px-4 align-top">
                      <span className="text-[12px] font-medium text-slate-700 dark:text-zinc-200">
                        {formatMethodLabel(ord.paymentMethod)}
                      </span>
                    </td>

                    {/* 5. Payment Status */}
                    <td className="py-3.5 px-4 align-top">
                      <div className="flex items-center gap-1.5">
                        <AdminBadge
                          variant={
                            PAYMENT_STATUS_BADGE[ord.paymentStatus] || "neutral"
                          }
                          dot
                        >
                          {ord.paymentStatus.toUpperCase()}
                        </AdminBadge>
                        {ord.paymentStatus !== "paid" && (
                          <button
                            type="button"
                            disabled={updatingId === ord._id}
                            onClick={() => openStatusModal(ord)}
                            title="Change Payment Status"
                            aria-label={`Change payment status for ${ord.orderNumber}`}
                            className="w-6 h-6 !rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-500 hover:text-indigo-600 dark:text-zinc-300 inline-flex items-center justify-center shrink-0 transition-colors disabled:opacity-50"
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                      {(ord.advancePaid || 0) > 0 && (
                        <span className="block text-[10.5px] font-mono text-slate-500 mt-1.5">
                          Adv: {formatCurrency(ord.advancePaid)} • Bal:{" "}
                          {formatCurrency(ord.dueBalance)}
                        </span>
                      )}
                    </td>

                    {/* 6. Fulfillment / Courier */}
                    <td className="py-3.5 px-4 align-top">
                      <div className="flex items-center gap-1.5">
                        <AdminBadge
                          variant={
                            ORDER_STATUS_BADGE[ord.orderStatus] || "neutral"
                          }
                          dot
                        >
                          {ord.orderStatus.toUpperCase()}
                        </AdminBadge>
                        <button
                          type="button"
                          disabled={updatingId === ord._id}
                          onClick={() => openStatusModal(ord)}
                          title="Change Fulfillment Status"
                          aria-label={`Change fulfillment status for ${ord.orderNumber}`}
                          className="w-6 h-6 !rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-500 hover:text-indigo-600 dark:text-zinc-300 inline-flex items-center justify-center shrink-0 transition-colors disabled:opacity-50"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                      </div>
                      {ord.courierProvider && (
                        <p className="text-[10.5px] text-slate-500 dark:text-zinc-400 mt-1.5 font-mono">
                          {ord.courierProvider.toUpperCase()}
                          {ord.courierTrackingCode
                            ? ` • ${ord.courierTrackingCode}`
                            : ""}
                        </p>
                      )}
                    </td>

                    {/* 6. Value */}
                    <td className="py-3.5 px-4 align-top text-right">
                      <p className="font-bold text-[13px] text-slate-900 dark:text-zinc-100 tabular-nums">
                        {formatCurrency(ord.totalPrice)}
                      </p>
                      {(ord.shippingFee || 0) > 0 && (
                        <p className="text-[10.5px] text-slate-400 mt-0.5">
                          incl. {formatCurrency(ord.shippingFee)} ship
                        </p>
                      )}
                      {(ord.discountAmount || 0) > 0 && (
                        <p className="text-[10.5px] text-emerald-600 mt-0.5">
                          -{formatCurrency(ord.discountAmount)} disc
                        </p>
                      )}
                    </td>

                    {/* 7. Actions */}
                    <td className="py-3 px-4 align-top text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          href={`/admin/orders/${ord._id}`}
                          title="Open Full Order Details"
                          aria-label="Open Full Order Details"
                          className="w-8 h-8 inline-flex items-center justify-center rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-600 dark:text-zinc-300 transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                        <a
                          href={`/api/pdf/invoice/${ord._id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Print PDF Invoice"
                          aria-label="Print PDF Invoice"
                          className="w-8 h-8 inline-flex items-center justify-center rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 transition-colors"
                        >
                          <Printer className="w-4 h-4" />
                        </a>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Status Update Modal */}
      <AdminModal
        open={Boolean(statusModalOrder)}
        onClose={() => setStatusModalOrder(null)}
        title={
          statusModalOrder
            ? `Update Status • #${statusModalOrder.orderNumber}`
            : "Update Status"
        }
        subtitle={
          statusModalOrder
            ? `${statusModalOrder.customerName || "Guest Customer"} • ${formatDate(
                statusModalOrder.createdAt,
              )}`
            : undefined
        }
        maxWidth="max-w-lg"
        footer={
          statusModalOrder && (
            <>
              <button
                type="button"
                onClick={() => setStatusModalOrder(null)}
                className="h-9 px-4 !rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 text-xs font-semibold text-slate-700 dark:text-zinc-200 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={updatingId === statusModalOrder._id}
                onClick={async () => {
                  const target = statusModalOrder;
                  await handleUpdateStatus(
                    target._id,
                    draftOrderStatus,
                    draftPaymentStatus,
                  );
                  setStatusModalOrder(null);
                }}
                className="h-9 px-4 !rounded-[5px] bg-indigo-600 hover:bg-indigo-700 text-xs font-semibold text-white transition-colors disabled:opacity-50 inline-flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {updatingId === statusModalOrder._id
                  ? "Saving..."
                  : "Save Changes"}
              </button>
            </>
          )
        }
      >
        {statusModalOrder && (
          <div className="space-y-5">
            {/* Current Status Summary Strip */}
            <div className="rounded-[10px] border border-[#E8EAEF] dark:border-zinc-800 bg-slate-50/60 dark:bg-zinc-950/50 p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Current Status
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <AdminBadge
                    variant={
                      PAYMENT_STATUS_BADGE[statusModalOrder.paymentStatus] ||
                      "neutral"
                    }
                    dot
                  >
                    {statusModalOrder.paymentStatus.toUpperCase()}
                  </AdminBadge>
                  <AdminBadge
                    variant={
                      ORDER_STATUS_BADGE[statusModalOrder.orderStatus] ||
                      "neutral"
                    }
                    dot
                  >
                    {statusModalOrder.orderStatus.toUpperCase()}
                  </AdminBadge>
                </div>
              </div>
              <div className="text-right">
                <p className="text-[11px] font-medium text-slate-400">
                  {formatMethodLabel(statusModalOrder.paymentMethod)}
                </p>
                <p className="text-sm font-bold text-slate-900 dark:text-zinc-100 tabular-nums">
                  {formatCurrency(statusModalOrder.totalPrice)}
                </p>
              </div>
            </div>

            {/* Outlined Select Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div
                className={`relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 transition-colors ${
                  statusModalOrder.paymentStatus === "paid"
                    ? "opacity-60 bg-slate-50 dark:bg-zinc-900/50"
                    : "focus-within:border-blue-600"
                }`}
              >
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500 z-10">
                  Payment Status
                </label>
                <select
                  value={draftPaymentStatus}
                  disabled={statusModalOrder.paymentStatus === "paid"}
                  onChange={(e) => setDraftPaymentStatus(e.target.value)}
                  className="w-full h-11 px-3 !bg-transparent text-[13px] font-medium text-slate-800 dark:text-zinc-100 focus:!outline-none !border-0 !ring-0 !shadow-none !rounded-none disabled:cursor-not-allowed"
                >
                  <option value="pending">Pending</option>
                  <option value="partial">Partial (Advance)</option>
                  <option value="paid">Paid</option>
                  <option value="failed">Failed</option>
                  <option value="refunded">Refunded</option>
                </select>
              </div>

              <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500 z-10">
                  Fulfillment Status
                </label>
                <select
                  value={draftOrderStatus}
                  onChange={(e) => setDraftOrderStatus(e.target.value)}
                  className="w-full h-11 px-3 !bg-transparent text-[13px] font-medium text-slate-800 dark:text-zinc-100 focus:!outline-none !border-0 !ring-0 !shadow-none !rounded-none"
                >
                  <option value="pending">Pending</option>
                  <option value="processing">Processing</option>
                  <option value="shipped">Shipped</option>
                  <option value="delivered">Delivered</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            </div>
          </div>
        )}
      </AdminModal>

      {/* Product / Order Details Modal */}
      <AdminModal
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={
          selectedOrder
            ? `Order #${selectedOrder.orderNumber}`
            : "Order Details"
        }
        subtitle={
          selectedOrder
            ? `Placed ${formatDate(selectedOrder.createdAt)} • ${formatMethodLabel(
                selectedOrder.paymentMethod,
              )}`
            : undefined
        }
        maxWidth="max-w-3xl"
        footer={
          selectedOrder && (
            <>
              <a
                href={`/api/pdf/invoice/${selectedOrder._id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="h-9 px-4 !rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 text-xs font-semibold text-slate-700 dark:text-zinc-200 transition-colors inline-flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Invoice
              </a>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="h-9 px-4 !rounded-[5px] bg-indigo-600 hover:bg-indigo-700 text-xs font-semibold text-white transition-colors inline-flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Done
              </button>
            </>
          )
        }
      >
        {selectedOrder && (
          <div className="space-y-4 text-xs">
            {/* Customer & Shipping Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="p-3.5 rounded-[10px] bg-slate-50/60 dark:bg-zinc-950/60 border border-[#E8EAEF] dark:border-zinc-800 space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Customer Contact
                </p>
                <p className="font-semibold text-slate-900 dark:text-zinc-100 text-[13px]">
                  {selectedOrder.customerName || "Guest Customer"}
                </p>
                <p className="text-slate-600 dark:text-zinc-400">
                  {selectedOrder.customerEmail || "No email"}
                </p>
                <p className="text-slate-600 dark:text-zinc-400">
                  {selectedOrder.customerPhone || "No phone"}
                </p>
              </div>

              <div className="p-3.5 rounded-[10px] bg-slate-50/60 dark:bg-zinc-950/60 border border-[#E8EAEF] dark:border-zinc-800 space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Shipping Destination
                </p>
                <p className="font-medium text-slate-900 dark:text-zinc-100 text-[13px]">
                  {selectedOrder.shippingAddress?.street || "—"}
                </p>
                <p className="text-slate-600 dark:text-zinc-400">
                  {[
                    selectedOrder.shippingAddress?.city,
                    selectedOrder.shippingAddress?.state,
                    selectedOrder.shippingAddress?.postalCode,
                  ]
                    .filter(Boolean)
                    .join(", ")}
                </p>
                <p className="text-slate-500 dark:text-zinc-400">
                  {selectedOrder.shippingAddress?.country || "Bangladesh"}
                </p>
              </div>
            </div>

            {/* Line Items */}
            <div className="rounded-[10px] border border-[#E8EAEF] dark:border-zinc-800 overflow-hidden bg-white dark:bg-zinc-900">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50/80 dark:bg-zinc-950/60 border-b border-slate-200 dark:border-zinc-800 text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-2.5 px-3.5">Product</th>
                    <th className="py-2.5 px-3.5">Color &amp; Size</th>
                    <th className="py-2.5 px-3.5 text-right">Qty</th>
                    <th className="py-2.5 px-3.5 text-right">Unit Price</th>
                    <th className="py-2.5 px-3.5 text-right">Line Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                  {(selectedOrder.items || []).map((item, idx) => {
                    const qty = Number(item.quantity ?? item.qty ?? 1);
                    const unit = Number(item.unitPrice ?? item.price ?? 0);
                    return (
                      <tr key={idx}>
                        <td className="py-3 px-3.5">
                          <div className="flex items-center gap-3">
                            {item.image ? (
                              <img
                                src={item.image}
                                alt={item.title}
                                className="w-10 h-10 rounded-[5px] object-cover border border-slate-200 dark:border-zinc-700 shrink-0"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded-[5px] bg-slate-100 dark:bg-zinc-800 flex items-center justify-center shrink-0">
                                <Package className="w-4 h-4 text-slate-400" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-900 dark:text-zinc-100 text-[12.5px]">
                                {item.title}
                              </p>
                              {item.sku && (
                                <span className="block text-[10.5px] font-mono text-slate-400 mt-0.5">
                                  {item.sku}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-[11px] font-medium text-slate-700 dark:text-zinc-200">
                              {item.color && (
                                <span
                                  className="w-2.5 h-2.5 rounded-full border border-slate-300 shrink-0"
                                  style={{ backgroundColor: item.color }}
                                />
                              )}
                              {item.colorName || item.color || "—"}
                            </span>
                            <span className="inline-flex items-center px-2 py-0.5 rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px] font-semibold text-slate-700 dark:text-zinc-200">
                              {item.size || "—"}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-3.5 text-right font-mono font-semibold text-slate-800 dark:text-zinc-200">
                          {qty}
                        </td>
                        <td className="py-3 px-3.5 text-right font-mono text-slate-600 dark:text-zinc-300">
                          {formatCurrency(unit)}
                        </td>
                        <td className="py-3 px-3.5 text-right font-bold text-slate-900 dark:text-zinc-100 tabular-nums">
                          {formatCurrency(unit * qty)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Financial Summary & Courier */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="p-3.5 rounded-[10px] border border-[#E8EAEF] dark:border-zinc-800 bg-slate-50/40 dark:bg-zinc-900/50 space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Courier &amp; Notes
                </p>
                <p>
                  <span className="text-slate-500">Courier:</span>{" "}
                  <span className="font-semibold text-slate-800 dark:text-zinc-200">
                    {selectedOrder.courierProvider
                      ? selectedOrder.courierProvider.toUpperCase()
                      : "Not Dispatched"}
                  </span>
                </p>
                {selectedOrder.courierTrackingCode && (
                  <p>
                    <span className="text-slate-500">Tracking:</span>{" "}
                    <span className="font-mono text-slate-800 dark:text-zinc-200">
                      {selectedOrder.courierTrackingCode}
                    </span>
                  </p>
                )}
                {selectedOrder.notes && (
                  <p className="text-slate-600 dark:text-zinc-400 pt-1">
                    Note: {selectedOrder.notes}
                  </p>
                )}
              </div>

              <div className="p-3.5 rounded-[10px] border border-[#E8EAEF] dark:border-zinc-800 bg-slate-50/40 dark:bg-zinc-900/50 space-y-1.5">
                <div className="flex justify-between text-slate-500">
                  <span>Subtotal</span>
                  <span className="tabular-nums">
                    {formatCurrency(selectedOrder.subtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Shipping</span>
                  <span className="tabular-nums">
                    {formatCurrency(selectedOrder.shippingFee)}
                  </span>
                </div>
                {(selectedOrder.discountAmount || 0) > 0 && (
                  <div className="flex justify-between text-emerald-600">
                    <span>Discount</span>
                    <span className="tabular-nums">
                      -{formatCurrency(selectedOrder.discountAmount)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-sm text-slate-900 dark:text-zinc-100 border-t border-slate-200 dark:border-zinc-800 pt-1.5">
                  <span>Total</span>
                  <span className="tabular-nums">
                    {formatCurrency(selectedOrder.totalPrice)}
                  </span>
                </div>
                {(selectedOrder.advancePaid || 0) > 0 && (
                  <div className="flex justify-between text-[11px] text-slate-500">
                    <span>Advance / Due</span>
                    <span className="tabular-nums">
                      {formatCurrency(selectedOrder.advancePaid)} /{" "}
                      {formatCurrency(selectedOrder.dueBalance)}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </AdminModal>

      {/* Bulk Courier Booking Modal */}
      <AdminModal
        open={bulkModalOpen}
        onClose={() => setBulkModalOpen(false)}
        title="Bulk Courier Parcel Booking"
        subtitle={`Book ${selectedOrderIds.length} selected order(s) to Steadfast or Pathao`}
        footer={
          <>
            <AdminButton variant="secondary" onClick={() => setBulkModalOpen(false)}>
              Close
            </AdminButton>
            {bulkResult && bulkResult.failed.length > 0 && (
              <AdminButton
                variant="secondary"
                loading={bulkSubmitting}
                onClick={async () => {
                  const retryIds = bulkResult.failed.map((f) => f.orderId);
                  setBulkSubmitting(true);
                  try {
                    const res = await fetch("/api/courier/bulk-book", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ orderIds: retryIds, provider: bulkProvider }),
                    });
                    const data = await res.json();
                    if (!res.ok) throw new Error(data.error || "Retry failed");
                    setBulkResult((prev) => ({
                      succeeded: [...(prev?.succeeded || []), ...(data.succeeded || [])],
                      failed: data.failed || [],
                    }));
                    toast.success(`Retried: ${data.succeeded?.length || 0} succeeded`);
                  } catch (err: any) {
                    toast.error(err.message || "Retry failed");
                  } finally {
                    setBulkSubmitting(false);
                  }
                }}
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Retry Failed ({bulkResult.failed.length})
              </AdminButton>
            )}
            <AdminButton
              loading={bulkSubmitting}
              onClick={async () => {
                setBulkSubmitting(true);
                try {
                  const res = await fetch("/api/courier/bulk-book", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      orderIds: selectedOrderIds,
                      provider: bulkProvider,
                    }),
                  });
                  const data = await res.json();
                  if (!res.ok) throw new Error(data.error || "Bulk booking failed");
                  setBulkResult(data);
                  setSelectedOrderIds([]);
                  toast.success(
                    `Booked ${data.succeeded?.length || 0} order(s), ${data.failed?.length || 0} failed`
                  );
                } catch (err: any) {
                  toast.error(err.message || "Bulk booking failed");
                } finally {
                  setBulkSubmitting(false);
                }
              }}
            >
              <Truck className="w-3.5 h-3.5" />
              Confirm Bulk Booking
            </AdminButton>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Courier Provider
            </label>
            <ModernSelect
              value={bulkProvider}
              onChange={(v) => setBulkProvider(v as "steadfast" | "pathao")}
              options={[
                { value: "steadfast", label: "Steadfast Courier" },
                { value: "pathao", label: "Pathao Courier" },
              ]}
            />
          </div>

          {bulkResult && (
            <div className="space-y-2.5 pt-1">
              {bulkResult.succeeded.length > 0 && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 space-y-1 dark:border-emerald-900/50 dark:bg-emerald-950/20">
                  <p className="font-bold text-emerald-800 dark:text-emerald-300">
                    Succeeded ({bulkResult.succeeded.length})
                  </p>
                  <div className="max-h-32 overflow-y-auto space-y-1 font-mono text-[11px]">
                    {bulkResult.succeeded.map((s) => (
                      <div key={s.orderId} className="flex justify-between">
                        <span>#{s.orderNumber}</span>
                        <span>CID: {s.consignmentId}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {bulkResult.failed.length > 0 && (
                <div className="rounded-lg border border-rose-200 bg-rose-50/70 p-3 space-y-1 dark:border-rose-900/50 dark:bg-rose-950/20">
                  <p className="font-bold text-rose-800 dark:text-rose-300">
                    Failed ({bulkResult.failed.length})
                  </p>
                  <div className="max-h-32 overflow-y-auto space-y-1 text-[11px] text-rose-700 dark:text-rose-300">
                    {bulkResult.failed.map((f) => (
                      <div key={f.orderId}>
                        <span className="font-mono">{f.orderId.slice(-6)}</span>: {f.error}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </AdminModal>
    </div>
  );
}
