"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Edit3,
  ExternalLink,
  FileText,
  History,
  Mail,
  MapPin,
  MessageSquarePlus,
  Package,
  Phone,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShoppingBag,
  Trash2,
  Truck,
  User,
  Wallet,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { IOrder, IOrderItem } from "@/types";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  AdminBadge,
  AdminButton,
  AdminCard,
  AdminField,
  AdminModal,
  AdminTableWrapper,
} from "@/components/admin/ui/AdminUI";
import { ModernSelect } from "@/components/ui/ModernSelect";
import { CourierBookingModal } from "@/components/admin/CourierBookingModal";

interface OrderNavLink {
  _id: string;
  orderNumber: string;
}

interface Props {
  initialOrder: IOrder & { user?: any; quoteId?: any };
  initialTransactions: any[];
  initialAuditLogs: any[];
  previousOrdersCount: number;
  prevOrder?: OrderNavLink | null;
  nextOrder?: OrderNavLink | null;
  userRole: string;
}

const PROGRESS_STAGES = [
  { id: "pending", label: "Pending", short: "Order placed" },
  { id: "confirmed", label: "Confirmed", short: "Verified" },
  { id: "processing", label: "Processing", short: "In prep" },
  { id: "packed", label: "Packed", short: "Ready to ship" },
  { id: "shipped", label: "Shipped", short: "In transit" },
  { id: "delivered", label: "Delivered", short: "Completed" },
];

const ORDER_STATUS_BADGE: Record<
  string,
  "warning" | "info" | "indigo" | "success" | "danger" | "neutral"
> = {
  pending: "warning",
  confirmed: "info",
  processing: "info",
  packed: "indigo",
  shipped: "indigo",
  delivered: "success",
  completed: "success",
  cancelled: "danger",
  failed: "danger",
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
  cancelled: "danger",
};

function getInitials(name?: string): string {
  if (!name) return "GU";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function AdminOrderDetailsClient({
  initialOrder,
  initialTransactions,
  initialAuditLogs,
  previousOrdersCount,
  prevOrder,
  nextOrder,
  userRole,
}: Props) {
  const [order, setOrder] = useState<any>(initialOrder);
  const [transactions, setTransactions] = useState<any[]>(initialTransactions);
  const [auditLogs, setAuditLogs] = useState<any[]>(initialAuditLogs);
  const [saving, setSaving] = useState(false);

  // Inline editing
  const [editingItems, setEditingItems] = useState(false);
  const [itemsDraft, setItemsDraft] = useState<IOrderItem[]>(initialOrder.items || []);

  // Notes & Instructions
  const [newAdminNote, setNewAdminNote] = useState("");
  const [packingNote, setPackingNote] = useState(initialOrder.packingInstructions || "");
  const [deliveryNote, setDeliveryNote] = useState(initialOrder.deliveryInstructions || "");

  // Modals
  const [editAddressOpen, setEditAddressOpen] = useState(false);
  const [addressDraft, setAddressDraft] = useState({
    fullName: initialOrder.shippingAddress?.fullName || initialOrder.customerName || "",
    companyName: initialOrder.shippingAddress?.companyName || "",
    phone: initialOrder.shippingAddress?.phone || initialOrder.customerPhone || "",
    street: initialOrder.shippingAddress?.street || "",
    city: initialOrder.shippingAddress?.city || "",
    state: initialOrder.shippingAddress?.state || "",
    postalCode: initialOrder.shippingAddress?.postalCode || "",
    country: initialOrder.shippingAddress?.country || "Bangladesh",
  });

  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentDraft, setPaymentDraft] = useState({
    amount: "",
    method: initialOrder.paymentMethod || "cash",
    reference: "",
  });

  const [refundModalOpen, setRefundModalOpen] = useState(false);
  const [refundDraft, setRefundDraft] = useState({
    amount: "",
    reason: "",
    method: initialOrder.paymentMethod || "bank_transfer",
    transactionId: "",
  });

  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");

  const [shipmentModalOpen, setShipmentModalOpen] = useState(false);
  const [shipmentProvider, setShipmentProvider] = useState<"steadfast" | "pathao">("steadfast");

  const [activeBottomTab, setActiveBottomTab] = useState<
    "payments" | "notes" | "timeline" | "refunds"
  >("payments");

  const canModify = ["admin", "manager"].includes(userRole);
  const isTerminal = ["cancelled", "failed"].includes(order.orderStatus);

  const patchOrder = async (payload: Record<string, any>, successMsg: string) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/orders/${order._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update order");

      setOrder(data.order);
      if (data.order.paymentTransactions) setTransactions(data.order.paymentTransactions);
      if (data.order.auditLogs) setAuditLogs(data.order.auditLogs);
      toast.success(successMsg);
      return true;
    } catch (err: any) {
      toast.error(err?.message || "Operation failed");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const [syncingCourier, setSyncingCourier] = useState(false);

  const handleSyncCourierStatus = async () => {
    setSyncingCourier(true);
    try {
      const res = await fetch(`/api/admin/courier/dispatch?orderId=${order._id}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to sync status");
      toast.success(`Courier status: ${data.courierStatus}`);
      const refreshed = await fetch(`/api/orders/${order._id}`, { cache: "no-store" });
      if (refreshed.ok) {
        const freshData = await refreshed.json();
        setOrder(freshData);
        if (freshData.auditLogs) setAuditLogs(freshData.auditLogs);
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to sync courier status");
    } finally {
      setSyncingCourier(false);
    }
  };

  const handleCreateShipment = async () => {
    if (order.courierConsignmentId) {
      toast.error("Shipment already exists for this order");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/admin/courier/dispatch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: order._id,
          provider: shipmentProvider,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Courier dispatch failed");

      toast.success(`Shipment created via ${shipmentProvider.toUpperCase()}`);
      setShipmentModalOpen(false);
      const refreshed = await fetch(`/api/orders/${order._id}`, { cache: "no-store" });
      if (refreshed.ok) {
        const freshData = await refreshed.json();
        setOrder(freshData);
        if (freshData.auditLogs) setAuditLogs(freshData.auditLogs);
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to create shipment");
    } finally {
      setSaving(false);
    }
  };

  const financials = useMemo(() => {
    const subtotal = Number(order.subtotal || 0);
    const shipping = Number(order.shippingFee || 0);
    const tax = Number(order.taxAmount || 0);
    const discount = Number(order.discountAmount || 0);
    const grandTotal = Number(order.totalPrice || 0);
    const amountPaid =
      order.paymentStatus === "paid" ? grandTotal : Number(order.advancePaid || 0);
    const refunded = Number(order.refundAmount || 0);
    const amountDue = Math.max(0, grandTotal - amountPaid);
    return { subtotal, shipping, tax, discount, grandTotal, amountPaid, refunded, amountDue };
  }, [order]);

  const normalizedStageStatus =
    order.orderStatus === "completed" ? "delivered" : order.orderStatus;
  const activeStageIdx = PROGRESS_STAGES.findIndex(
    (s) => s.id === normalizedStageStatus
  );

  const combinedTimeline = useMemo(() => {
    const fromOrder = (order.activityTimeline || []).map((a: any) => ({
      type: a.type,
      description: a.description,
      actorName: a.actorName || "System",
      createdAt: a.createdAt,
    }));
    const fromAudit = (auditLogs || []).map((l: any) => ({
      type: l.action,
      description: l.summary,
      actorName: l.actorName || "Admin",
      createdAt: l.createdAt,
    }));
    return [...fromOrder, ...fromAudit].sort(
      (a, b) =>
        new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
    );
  }, [order.activityTimeline, auditLogs]);

  const userObj = order.user && typeof order.user === "object" ? order.user : null;

  const itemsList: IOrderItem[] = editingItems ? itemsDraft : order.items || [];

  return (
    <div className="space-y-5">
      {/* 1. Centered Top Header Bar (matching reference layout) */}
      <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl px-4 sm:px-5 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[13.5px] font-medium text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Orders
          </Link>
        </div>

        <div className="text-left md:text-center">
          <div className="flex flex-wrap md:justify-center items-center gap-2">
            <h1 className="!text-[17px] sm:!text-[18px] font-bold tracking-tight text-slate-900 dark:text-zinc-50">
              Order #{order.orderNumber}
            </h1>
            <AdminBadge variant={ORDER_STATUS_BADGE[order.orderStatus] || "neutral"} dot>
              {order.orderStatus.toUpperCase()}
            </AdminBadge>
            <AdminBadge variant={PAYMENT_STATUS_BADGE[order.paymentStatus] || "neutral"} dot>
              {order.paymentStatus.toUpperCase()}
            </AdminBadge>
          </div>
          <p className="text-[11.5px] text-slate-500 dark:text-zinc-400 inline-flex items-center gap-1.5 mt-0.5">
            <Calendar className="w-3 h-3" />
            Placed on {formatDate(order.createdAt)} •{" "}
            {order.orderType === "bulk" ? "Wholesale / B2B" : "Retail"} •{" "}
            {order.salesChannel === "offline" ? "POS" : "Website"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={`/api/pdf/packing-slip/${order._id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-[5px] border border-sky-200 dark:border-sky-800 bg-sky-50/80 dark:bg-sky-950/40 text-[13.5px] font-semibold text-sky-700 dark:text-sky-300 hover:bg-sky-100/80 dark:hover:bg-sky-950/60 transition-colors whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
            Order Ticket
          </a>
          <a
            href={`/api/pdf/invoice/${order._id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[5px] bg-indigo-600 hover:bg-indigo-700 text-[13.5px] font-semibold text-white transition-colors whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            Invoice / Receipt
          </a>
        </div>
      </div>

      {/* 2. 4-Column Summary Cards Grid (matching reference layout) */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Card 1: Order Summary */}
        <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-4 flex flex-col">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-sky-50 dark:bg-sky-950/40 text-sky-600 flex items-center justify-center">
                <FileText className="w-3.5 h-3.5" />
              </div>
              <h2 className="!text-[13px] font-bold text-slate-900 dark:text-zinc-100 leading-tight">
                Order Summary
              </h2>
            </div>
            <AdminBadge variant="neutral">{order.paymentMethod.toUpperCase()}</AdminBadge>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-zinc-800 text-[13px] mt-1">
            <div className="py-2.5 flex justify-between gap-2">
              <span className="text-slate-500">Order Number</span>
              <span className="font-mono font-semibold text-slate-900 dark:text-zinc-100">
                {order.orderNumber}
              </span>
            </div>
            <div className="py-2.5 flex justify-between gap-2">
              <span className="text-slate-500">Invoice / PO</span>
              <span className="font-mono font-semibold text-slate-900 dark:text-zinc-100">
                {order.poNumber || order.invoiceNumber}
              </span>
            </div>
            <div className="py-2.5 flex justify-between gap-2">
              <span className="text-slate-500">Order Date</span>
              <span className="font-medium text-slate-900 dark:text-zinc-100">
                {formatDate(order.createdAt)}
              </span>
            </div>
            <div className="py-2.5 flex justify-between gap-2">
              <span className="text-slate-500">Grand Total</span>
              <span className="font-bold text-slate-900 dark:text-zinc-100">
                {formatCurrency(financials.grandTotal)}
              </span>
            </div>
            <div className="py-2.5 flex justify-between gap-2">
              <span className="text-slate-500">Amount Due</span>
              <span className="font-bold text-amber-600 dark:text-amber-400">
                {formatCurrency(financials.amountDue)}
              </span>
            </div>
          </div>
        </div>

        {/* Card 2: Shipment Address */}
        <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-4 flex flex-col">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-sky-50 dark:bg-sky-950/40 text-sky-600 flex items-center justify-center">
                <Truck className="w-3.5 h-3.5" />
              </div>
              <h2 className="!text-[13px] font-bold text-slate-900 dark:text-zinc-100 leading-tight">
                Shipment Address
              </h2>
            </div>
            {canModify && (
              <button
                type="button"
                onClick={() => setEditAddressOpen(true)}
                className="text-[11px] font-semibold text-indigo-600 hover:underline inline-flex items-center gap-1"
              >
                <Edit3 className="w-3 h-3" />
                Edit
              </button>
            )}
          </div>

          <div className="divide-y divide-slate-100 dark:divide-zinc-800 text-[13px] mt-1">
            <div className="py-2 flex justify-between gap-2">
              <span className="text-slate-500">Recipient</span>
              <span className="font-semibold text-slate-900 dark:text-zinc-100 text-right">
                {order.shippingAddress?.fullName || order.customerName}
              </span>
            </div>
            {order.shippingAddress?.companyName && (
              <div className="py-2 flex justify-between gap-2">
                <span className="text-slate-500">Company</span>
                <span className="font-medium text-slate-900 dark:text-zinc-100 text-right">
                  {order.shippingAddress.companyName}
                </span>
              </div>
            )}
            <div className="py-2 flex justify-between gap-2">
              <span className="text-slate-500 shrink-0">Address</span>
              <span className="font-medium text-slate-900 dark:text-zinc-100 text-right">
                {order.shippingAddress?.street || "—"}
              </span>
            </div>
            <div className="py-2 flex justify-between gap-2">
              <span className="text-slate-500">Thana / City</span>
              <span className="font-medium text-slate-900 dark:text-zinc-100 text-right">
                {order.shippingAddress?.city || "—"}
              </span>
            </div>
            <div className="py-2 flex justify-between gap-2">
              <span className="text-slate-500">District / State</span>
              <span className="font-medium text-slate-900 dark:text-zinc-100 text-right">
                {order.shippingAddress?.state || "—"}
              </span>
            </div>
            <div className="py-2 flex justify-between gap-2">
              <span className="text-slate-500">Postal Code</span>
              <span className="font-mono font-medium text-slate-900 dark:text-zinc-100 text-right">
                {order.shippingAddress?.postalCode || "—"}
              </span>
            </div>
            <div className="py-2 flex justify-between gap-2">
              <span className="text-slate-500">Country</span>
              <span className="font-medium text-slate-900 dark:text-zinc-100 text-right">
                {order.shippingAddress?.country || "Bangladesh"}
              </span>
            </div>
          </div>
        </div>

        {/* Card 3: Courier & Dispatch */}
        <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-4 flex flex-col">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 flex items-center justify-center">
                <Truck className="w-3.5 h-3.5" />
              </div>
              <h2 className="!text-[13px] font-bold text-slate-900 dark:text-zinc-100 leading-tight">
                Courier &amp; Dispatch
              </h2>
            </div>
            {!order.courierConsignmentId && !isTerminal ? (
              <AdminButton
                size="sm"
                className="whitespace-nowrap !rounded-[5px]"
                onClick={() => setShipmentModalOpen(true)}
              >
                Create Shipment
              </AdminButton>
            ) : order.courierConsignmentId ? (
              <AdminButton
                size="sm"
                variant="secondary"
                loading={syncingCourier}
                className="whitespace-nowrap !rounded-[5px]"
                onClick={handleSyncCourierStatus}
              >
                <RefreshCw className="w-3 h-3" />
                Sync Status
              </AdminButton>
            ) : null}
          </div>
          <div className="divide-y divide-slate-100 dark:divide-zinc-800 text-[13px] mt-1">
            <div className="py-2.5 flex justify-between gap-2">
              <span className="text-slate-500">Courier Provider</span>
              <span className="font-semibold text-slate-900 dark:text-zinc-100">
                {order.courierProvider ? order.courierProvider.toUpperCase() : "Unassigned"}
              </span>
            </div>
            <div className="py-2.5 flex justify-between gap-2">
              <span className="text-slate-500">Tracking Code</span>
              <span className="font-mono font-medium text-slate-900 dark:text-zinc-100">
                {order.courierTrackingCode || "—"}
              </span>
            </div>
            <div className="py-2.5 flex justify-between gap-2">
              <span className="text-slate-500">Consignment ID</span>
              <span className="font-mono font-medium text-slate-900 dark:text-zinc-100">
                {order.courierConsignmentId || "—"}
              </span>
            </div>
            <div className="py-2.5 flex justify-between gap-2">
              <span className="text-slate-500">Shipping Method</span>
              <span className="font-medium text-slate-900 dark:text-zinc-100">
                {order.shippingMethod || "Standard Delivery"}
              </span>
            </div>
            <div className="py-2.5 flex justify-between gap-2">
              <span className="text-slate-500">Courier Status</span>
              <span className="font-medium text-slate-900 dark:text-zinc-100">
                {order.courierStatus || order.orderStatus.toUpperCase()}
              </span>
            </div>
          </div>
        </div>

        {/* Card 4: Customer Details */}
        <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-4 flex flex-col">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-sky-50 dark:bg-sky-950/40 text-sky-600 flex items-center justify-center">
                <User className="w-3.5 h-3.5" />
              </div>
              <h2 className="!text-[13px] font-bold text-slate-900 dark:text-zinc-100 leading-tight">
                Customer Details
              </h2>
            </div>
            <span className="text-[11px] text-slate-400">
              {previousOrdersCount} prev orders
            </span>
          </div>

          <div className="py-3 flex items-center gap-3 border-b border-slate-100 dark:border-zinc-800">
            <div className="w-9 h-9 rounded-full bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 font-bold text-xs flex items-center justify-center shrink-0">
              {getInitials(order.customerName)}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 dark:text-zinc-100 truncate">
                {order.customerName || "Guest Customer"}
              </p>
              <p className="text-[11px] text-slate-500">
                {order.orderType === "bulk" ? "Wholesale Partner" : "Retail Customer"}
              </p>
            </div>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-zinc-800 text-[13px] mt-1">
            <div className="py-2.5 flex justify-between gap-2 items-center">
              <span className="text-slate-500 inline-flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-slate-400" /> Email
              </span>
              <span className="font-medium text-indigo-600 dark:text-indigo-400 truncate">
                {order.customerEmail || "—"}
              </span>
            </div>
            <div className="py-2.5 flex justify-between gap-2 items-center">
              <span className="text-slate-500 inline-flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-slate-400" /> Phone
              </span>
              <span className="font-medium text-slate-900 dark:text-zinc-100">
                {order.customerPhone || order.shippingAddress?.phone || "—"}
              </span>
            </div>
            <div className="py-2.5 flex justify-between gap-2 items-center">
              <span className="text-slate-500 inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400" /> Billing
              </span>
              <span className="text-[12.5px] font-medium text-slate-600 dark:text-zinc-300">
                {order.billingAddress?.street ? "Custom Address" : "Same as Shipping"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Fulfillment Progress & Quick Controls */}
      <div className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[12px] p-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E8EAEF]/80 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-[6px] bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-3.5 h-3.5" />
              </div>
              <h2 className="!text-[13px] font-bold text-slate-900 dark:text-zinc-100 leading-tight">
                Fulfillment Progress &amp; Quick Controls
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="w-40">
                <ModernSelect
                  value={order.orderStatus}
                  onChange={(val: string) =>
                    patchOrder({ orderStatus: val }, `Order status updated to ${val}`)
                  }
                  triggerClassName="h-8 !rounded-[5px]"
                  align="right"
                  options={[
                    { value: "pending", label: "Pending" },
                    { value: "confirmed", label: "Confirmed" },
                    { value: "processing", label: "Processing" },
                    { value: "packed", label: "Packed" },
                    { value: "shipped", label: "Shipped" },
                    { value: "delivered", label: "Delivered" },
                    { value: "completed", label: "Completed" },
                    { value: "cancelled", label: "Cancelled" },
                  ]}
                />
              </div>
              {canModify && !isTerminal && (
                <button
                  type="button"
                  onClick={() => setCancelModalOpen(true)}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[5px] border border-rose-200 bg-rose-50/80 hover:bg-rose-100/80 text-xs font-semibold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300 transition-colors"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Cancel</span>
                </button>
              )}
            </div>
          </div>

          {isTerminal ? (
            <div className="mt-3 p-3 rounded-[8px] bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>
                Order {order.orderStatus.toUpperCase()}
                {order.cancellationReason ? ` — ${order.cancellationReason}` : ""}
              </span>
            </div>
          ) : (
            <div className="mt-3.5">
              <div className="relative grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                {PROGRESS_STAGES.map((stage, idx) => {
                  const completed = activeStageIdx > idx;
                  const current = activeStageIdx === idx;
                  const activeOrDone = completed || current;

                  return (
                    <button
                      key={stage.id}
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        patchOrder({ orderStatus: stage.id }, `Order moved to ${stage.label}`)
                      }
                      className={`group relative flex items-center gap-2.5 p-2.5 rounded-[8px] border text-left transition-colors ${
                        current
                          ? "border-indigo-500 bg-indigo-50/80 text-indigo-900 dark:border-indigo-500 dark:bg-indigo-950/40 dark:text-indigo-200"
                          : completed
                          ? "border-emerald-200/90 dark:border-emerald-800/80 bg-emerald-50/60 dark:bg-emerald-950/25 text-emerald-800 dark:text-emerald-300 hover:border-emerald-300"
                          : "border-[#E8EAEF] dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950/40 text-slate-500 dark:text-zinc-400 hover:border-slate-300 hover:bg-white dark:hover:bg-zinc-800/60"
                      }`}
                    >
                      <div
                        className={`w-6 h-6 rounded-[6px] flex items-center justify-center text-[11px] font-bold shrink-0 transition-colors ${
                          current
                            ? "bg-indigo-600 text-white"
                            : completed
                            ? "bg-emerald-600 text-white"
                            : "bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-700 text-slate-500 dark:text-zinc-400"
                        }`}
                      >
                        {activeOrDone ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <span>0{idx + 1}</span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold leading-tight truncate">
                          {stage.label}
                        </p>
                        <p
                          className={`text-[10.5px] truncate mt-0.5 ${
                            current
                              ? "text-indigo-600/80 dark:text-indigo-300/80"
                              : completed
                              ? "text-emerald-600/80 dark:text-emerald-400/80"
                              : "text-slate-400"
                          }`}
                        >
                          {stage.short}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
      </div>

      {/* 4. Full-Width Product Table Card */}
      <div className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[12px] overflow-hidden">
        <div className="px-4 sm:px-5 py-3 border-b border-[#E8EAEF]/80 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-[6px] bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 flex items-center justify-center">
              <ShoppingBag className="w-3.5 h-3.5" />
            </div>
            <h2 className="!text-[13px] font-bold text-slate-900 dark:text-zinc-100 leading-tight">
              Product
            </h2>
            <span className="px-2 py-0.5 rounded-[5px] bg-slate-100 dark:bg-zinc-800 border border-[#E8EAEF] dark:border-zinc-700 text-[11px] font-semibold text-slate-600 dark:text-zinc-300 tabular-nums">
              {itemsList.length} Items
            </span>
          </div>

          <div className="flex items-center gap-2">
            {canModify && !isTerminal && (
              <>
                {editingItems ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setItemsDraft(order.items || []);
                        setEditingItems(false);
                      }}
                      className="h-8 px-3 rounded-[5px] border border-[#E8EAEF] dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-medium text-slate-700 dark:text-zinc-200 hover:bg-slate-50 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={async () => {
                        const ok = await patchOrder(
                          { updateItems: itemsDraft },
                          "Order items & totals updated"
                        );
                        if (ok) setEditingItems(false);
                      }}
                      className="h-8 px-3.5 rounded-[5px] bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors disabled:opacity-50"
                    >
                      {saving ? "Saving..." : "Save Items"}
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setItemsDraft(order.items || []);
                      setEditingItems(true);
                    }}
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[5px] border border-[#E8EAEF] dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 text-xs font-medium text-slate-700 dark:text-zinc-200 transition-colors"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-slate-500" />
                    <span>Edit Items</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 dark:bg-zinc-950/60 border-b border-[#E8EAEF] dark:border-zinc-800 text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                <th className="py-2.5 px-4">Style / SKU</th>
                <th className="py-2.5 px-3">Color</th>
                <th className="py-2.5 px-3 text-center">Size</th>
                <th className="py-2.5 px-3">Product image</th>
                <th className="py-2.5 px-3">Description</th>
                <th className="py-2.5 px-3 text-center">Quantity</th>
                <th className="py-2.5 px-3 text-right">Unit price</th>
                <th className="py-2.5 px-3 text-right">Line total</th>
                <th className="py-2.5 px-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8EAEF]/70 dark:divide-zinc-800">
              {itemsList.map((item: IOrderItem, idx: number) => {
                const qty = Number(item.quantity ?? item.qty ?? 1);
                const unit = Number(item.unitPrice ?? item.price ?? 0);
                const productHref = item.productId
                  ? `/admin/products/${item.productId}`
                  : typeof item.product === "string"
                  ? `/admin/products/${item.product}`
                  : `/products/${item.slug}`;

                return (
                  <tr
                    key={idx}
                    className="hover:bg-slate-50/60 dark:hover:bg-zinc-800/40 transition-colors"
                  >
                    <td className="py-3 px-4">
                      <span className="inline-block px-2 py-1 rounded-[5px] border border-[#E8EAEF] dark:border-zinc-700 bg-slate-50/60 dark:bg-zinc-800/50 font-mono text-[11px] font-medium text-slate-700 dark:text-zinc-200">
                        {item.sku || item.styleId || item.slug}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-[5px] border border-[#E8EAEF] dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px] font-medium text-slate-700 dark:text-zinc-200">
                        <span
                          className="w-2.5 h-2.5 rounded-[3px] border border-black/15 shrink-0"
                          style={{ backgroundColor: item.color || "#94a3b8" }}
                        />
                        {item.colorName || item.color}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span className="inline-flex items-center justify-center min-w-[28px] h-7 px-2 rounded-[5px] border border-[#E8EAEF] dark:border-zinc-700 bg-white dark:bg-zinc-900 font-semibold text-slate-800 dark:text-zinc-200">
                        {item.size}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.title}
                          className="w-9 h-9 rounded-[6px] object-cover border border-[#E8EAEF] dark:border-zinc-700"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded-[6px] bg-slate-100 dark:bg-zinc-800 flex items-center justify-center">
                          <Package className="w-4 h-4 text-slate-400" />
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <Link
                        href={productHref}
                        className="font-semibold text-slate-900 dark:text-zinc-100 hover:text-indigo-600 transition-colors"
                      >
                        {item.title}
                      </Link>
                      <p className="text-[11px] text-slate-400">
                        {item.isBulkTierApplied ? "Wholesale Bulk Tier" : "Standard Retail"}
                      </p>
                    </td>
                    <td className="py-3 px-3 text-center">
                      {editingItems ? (
                        <div className="inline-flex items-center gap-1">
                          <input
                            type="number"
                            min={1}
                            value={qty}
                            onChange={(e) => {
                              const next = [...itemsDraft];
                              next[idx] = {
                                ...next[idx],
                                quantity: Math.max(1, Number(e.target.value) || 1),
                              };
                              setItemsDraft(next);
                            }}
                            className="w-16 h-8 px-2 text-center font-mono rounded-[5px]"
                          />
                          <button
                            type="button"
                            disabled={itemsDraft.length <= 1}
                            onClick={() =>
                              setItemsDraft((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="p-1 text-rose-500 hover:bg-rose-50 rounded-[5px] disabled:opacity-30"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <span className="inline-flex items-center justify-center min-w-[34px] h-7 px-2.5 rounded-[5px] border border-[#E8EAEF] dark:border-zinc-700 bg-white dark:bg-zinc-900 font-semibold tabular-nums text-slate-800 dark:text-zinc-200">
                          {qty}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-zinc-300">
                      {formatCurrency(unit)}
                    </td>
                    <td className="py-3 px-3 text-right font-bold tabular-nums text-slate-900 dark:text-zinc-100">
                      {formatCurrency(unit * qty)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <AdminBadge
                        variant={ORDER_STATUS_BADGE[order.orderStatus] || "warning"}
                        dot
                      >
                        {order.orderStatus.charAt(0).toUpperCase() + order.orderStatus.slice(1)}
                      </AdminBadge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 5. Financials, Payments, Notes & Timeline Tabs */}
      <div className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[12px] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8EAEF]/80 dark:border-zinc-800 pb-3">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-[8px] border border-[#E8EAEF] dark:border-zinc-800 bg-slate-100/70 dark:bg-zinc-800/70">
            {[
              { id: "payments", label: "Payments & Financial Summary", icon: CreditCard },
              { id: "notes", label: "Notes & Instructions", icon: MessageSquarePlus },
              { id: "timeline", label: "Activity Timeline", icon: History },
              { id: "refunds", label: "Refunds & Confirmation", icon: RotateCcw },
            ].map((t) => {
              const Icon = t.icon;
              const active = activeBottomTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveBottomTab(t.id as any)}
                  className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-[6px] text-xs font-medium transition-colors ${
                    active
                      ? "bg-white dark:bg-zinc-900 text-indigo-600 dark:text-indigo-400 border border-[#E8EAEF]/80 dark:border-zinc-700 font-semibold"
                      : "text-slate-600 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-zinc-100"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            {canModify && financials.amountDue > 0 && (
              <button
                type="button"
                onClick={() => setPaymentModalOpen(true)}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[5px] bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Record Payment</span>
              </button>
            )}
            <button
              type="button"
              disabled={saving || !order.customerEmail}
              onClick={() =>
                patchOrder({ sendConfirmation: true }, "Confirmation email sent")
              }
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[5px] border border-[#E8EAEF] dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 text-xs font-medium text-slate-700 dark:text-zinc-200 transition-colors disabled:opacity-50"
            >
              <Mail className="w-3.5 h-3.5 text-slate-500" />
              <span>Send Email</span>
            </button>
          </div>
        </div>

        {activeBottomTab === "payments" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
            <div className="p-4 rounded-[10px] bg-slate-50/70 dark:bg-zinc-950/60 border border-[#E8EAEF] dark:border-zinc-800 space-y-2.5">
              <p className="text-[13px] font-bold text-slate-800 dark:text-zinc-100 pb-2 border-b border-[#E8EAEF]/80 dark:border-zinc-800">
                Financial Breakdown
              </p>
              <div className="flex justify-between items-center gap-2">
                <span className="text-[13px] text-slate-500 dark:text-zinc-400">Subtotal</span>
                <span className="text-[14px] font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
                  {formatCurrency(financials.subtotal)}
                </span>
              </div>
              <div className="flex justify-between items-center gap-2">
                <span className="text-[13px] text-slate-500 dark:text-zinc-400">Shipping</span>
                <span className="text-[14px] font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
                  {formatCurrency(financials.shipping)}
                </span>
              </div>
              {financials.tax > 0 && (
                <div className="flex justify-between items-center gap-2">
                  <span className="text-[13px] text-slate-500 dark:text-zinc-400">Tax / VAT</span>
                  <span className="text-[14px] font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
                    {formatCurrency(financials.tax)}
                  </span>
                </div>
              )}
              {financials.discount > 0 && (
                <div className="flex justify-between items-center gap-2">
                  <span className="text-[13px] text-slate-500 dark:text-zinc-400">Discount</span>
                  <span className="text-[14px] font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                    -{formatCurrency(financials.discount)}
                  </span>
                </div>
              )}
              <div className="flex justify-between items-center gap-2 border-t border-[#E8EAEF] dark:border-zinc-800 pt-2.5">
                <span className="text-[13px] font-medium text-slate-600 dark:text-zinc-300">
                  Grand Total
                </span>
                <span className="text-[14px] font-bold tabular-nums text-slate-900 dark:text-zinc-100">
                  {formatCurrency(financials.grandTotal)}
                </span>
              </div>
              <div className="flex justify-between items-center gap-2">
                <span className="text-[13px] text-slate-500 dark:text-zinc-400">Paid</span>
                <span className="text-[14px] font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                  {formatCurrency(financials.amountPaid)}
                </span>
              </div>
              {financials.refunded > 0 && (
                <div className="flex justify-between items-center gap-2">
                  <span className="text-[13px] text-slate-500 dark:text-zinc-400">Refunded</span>
                  <span className="text-[14px] font-semibold tabular-nums text-rose-700 dark:text-rose-400">
                    -{formatCurrency(financials.refunded)}
                  </span>
                </div>
              )}
              <div className="flex justify-between items-center gap-2 border-t border-[#E8EAEF] dark:border-zinc-800 pt-2.5">
                <span className="text-[13px] font-medium text-slate-600 dark:text-zinc-300">
                  Amount Due
                </span>
                <span className="text-[14px] font-bold tabular-nums text-amber-700 dark:text-amber-400">
                  {formatCurrency(financials.amountDue)}
                </span>
              </div>
            </div>

            <div className="lg:col-span-2">
              {transactions.length === 0 ? (
                <div className="p-6 rounded-[10px] border border-dashed border-[#E8EAEF] dark:border-zinc-800 text-center text-xs text-slate-500">
                  No gateway transaction records logged yet for this order.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {transactions.map((tx) => (
                    <div
                      key={tx._id}
                      className="rounded-[10px] border border-[#E8EAEF] dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E8EAEF]/80 dark:border-zinc-800">
                        <span className="text-[13px] font-bold text-slate-800 dark:text-zinc-100">
                          {String(tx.gateway || "sslcommerz").toUpperCase()}
                        </span>
                        <AdminBadge
                          variant={tx.status === "paid" ? "success" : "danger"}
                          dot
                        >
                          {String(tx.status).toUpperCase()}
                        </AdminBadge>
                      </div>

                      <div className="divide-y divide-[#E8EAEF]/70 dark:divide-zinc-800">
                        <div className="py-2 flex items-center justify-between gap-2">
                          <span className="text-[13px] text-slate-500 dark:text-zinc-400">
                            Transaction ID
                          </span>
                          <span className="text-[14px] font-mono font-semibold text-slate-900 dark:text-zinc-100 truncate">
                            {tx.transactionId || "—"}
                          </span>
                        </div>
                        <div className="py-2 flex items-center justify-between gap-2">
                          <span className="text-[13px] text-slate-500 dark:text-zinc-400">
                            Amount
                          </span>
                          <span className="text-[14px] font-semibold tabular-nums text-slate-900 dark:text-zinc-100">
                            {formatCurrency(tx.amount)} {tx.currency || "BDT"}
                          </span>
                        </div>
                        <div className="py-2 flex items-center justify-between gap-2">
                          <span className="text-[13px] text-slate-500 dark:text-zinc-400">
                            Date
                          </span>
                          <span className="text-[14px] font-semibold text-slate-900 dark:text-zinc-100">
                            {formatDate(tx.validatedAt || tx.createdAt)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeBottomTab === "notes" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start pt-1 text-xs">
            {/* Column 1: Instructions Form (Row-wise Outlined Inputs) */}
            <div className="p-4 rounded-[10px] border border-[#E8EAEF] dark:border-zinc-800 bg-slate-50/40 dark:bg-zinc-950/40 space-y-4">
              <div className="group relative rounded-[5px] border border-slate-300/90 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 dark:focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-600/20 transition-colors">
                <label
                  htmlFor="order-packing-instructions"
                  className="absolute -top-2 left-3 px-1 bg-white dark:bg-zinc-900 !text-[11px] font-medium !text-slate-500 dark:!text-zinc-400 group-focus-within:!text-blue-600 dark:group-focus-within:!text-blue-400 leading-none z-10"
                >
                  Packing Instructions
                </label>
                <textarea
                  id="order-packing-instructions"
                  rows={2}
                  value={packingNote}
                  onChange={(e) => setPackingNote(e.target.value)}
                  placeholder="Enter packing instructions..."
                  className="!border-0 !bg-transparent !ring-0 !shadow-none w-full p-3 text-sm text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 resize-none focus:outline-none"
                />
              </div>

              <div className="group relative rounded-[5px] border border-slate-300/90 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 dark:focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-600/20 transition-colors">
                <label
                  htmlFor="order-delivery-instructions"
                  className="absolute -top-2 left-3 px-1 bg-white dark:bg-zinc-900 !text-[11px] font-medium !text-slate-500 dark:!text-zinc-400 group-focus-within:!text-blue-600 dark:group-focus-within:!text-blue-400 leading-none z-10"
                >
                  Delivery Instructions
                </label>
                <textarea
                  id="order-delivery-instructions"
                  rows={2}
                  value={deliveryNote}
                  onChange={(e) => setDeliveryNote(e.target.value)}
                  placeholder="Enter delivery instructions..."
                  className="!border-0 !bg-transparent !ring-0 !shadow-none w-full p-3 text-sm text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 resize-none focus:outline-none"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    patchOrder(
                      { packingInstructions: packingNote, deliveryInstructions: deliveryNote },
                      "Instructions saved"
                    )
                  }
                  className="inline-flex items-center gap-1.5 h-9 px-4 rounded-[5px] border border-[#E8EAEF] dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 text-xs font-semibold text-slate-700 dark:text-zinc-200 transition-colors disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Instructions"}
                </button>
              </div>
            </div>

            {/* Column 2: Internal Admin Note Form (Outlined Input) */}
            <div className="p-4 rounded-[10px] border border-[#E8EAEF] dark:border-zinc-800 bg-slate-50/40 dark:bg-zinc-950/40 space-y-3">
              <div className="flex items-stretch gap-2">
                <div className="group relative flex-1 rounded-[5px] border border-slate-300/90 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 dark:focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-600/20 transition-colors">
                  <label
                    htmlFor="order-admin-note"
                    className="absolute -top-2 left-3 px-1 bg-white dark:bg-zinc-900 !text-[11px] font-medium !text-slate-500 dark:!text-zinc-400 group-focus-within:!text-blue-600 dark:group-focus-within:!text-blue-400 leading-none z-10"
                  >
                    Internal Admin Note
                  </label>
                  <input
                    id="order-admin-note"
                    type="text"
                    value={newAdminNote}
                    onChange={(e) => setNewAdminNote(e.target.value)}
                    placeholder="Add an internal admin note..."
                    className="!border-0 !bg-transparent !ring-0 !shadow-none w-full h-11 px-3.5 text-sm text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  disabled={!newAdminNote.trim() || saving}
                  onClick={async () => {
                    const ok = await patchOrder(
                      { addAdminNote: newAdminNote },
                      "Internal note added"
                    );
                    if (ok) setNewAdminNote("");
                  }}
                  className="h-11 px-4 rounded-[5px] bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors disabled:opacity-50 shrink-0"
                >
                  Add Note
                </button>
              </div>
              {(order.adminNotes || []).map((n: any, idx: number) => (
                <div
                  key={idx}
                  className="p-2.5 rounded-lg bg-slate-50 dark:bg-zinc-950/60 border border-slate-200 dark:border-zinc-800"
                >
                  <p>{n.text}</p>
                  <p className="text-[10.5px] text-slate-400 mt-1">
                    {n.authorName} • {formatDate(n.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeBottomTab === "timeline" && (
          <div>
            {combinedTimeline.length === 0 ? (
              <p className="text-[12px] text-slate-500">
                Order created on {formatDate(order.createdAt)}.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {combinedTimeline.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2.5 p-3 rounded-[10px] border border-[#E8EAEF] dark:border-zinc-800 bg-slate-50/40 dark:bg-zinc-900/50"
                  >
                    <span className="inline-flex items-center justify-center w-5 h-5 rounded-[5px] bg-slate-100 dark:bg-zinc-800 text-[10.5px] font-bold text-slate-600 dark:text-zinc-300 tabular-nums shrink-0 mt-0.5">
                      {combinedTimeline.length - idx}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[12px] font-semibold text-slate-900 dark:text-zinc-100 leading-snug">
                        {item.description}
                      </p>
                      <p className="text-[10.5px] text-slate-500 dark:text-zinc-400 mt-0.5">
                        {item.type} • by {item.actorName} • {formatDate(item.createdAt)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeBottomTab === "refunds" && (
          <div className="flex flex-wrap items-center justify-between gap-4 text-xs">
            <div>
              <p className="font-semibold text-slate-900 dark:text-zinc-100">
                Refunded Amount: {formatCurrency(financials.refunded)}
              </p>
              {order.refundReason && (
                <p className="text-slate-500 mt-0.5">
                  Reason: {order.refundReason} ({order.refundTransactionId})
                </p>
              )}
            </div>
            {canModify && financials.amountPaid > financials.refunded && (
              <AdminButton
                variant="warning"
                size="sm"
                onClick={() => {
                  setRefundDraft((d) => ({
                    ...d,
                    amount: String(financials.amountPaid - financials.refunded),
                  }));
                  setRefundModalOpen(true);
                }}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Process Refund
              </AdminButton>
            )}
          </div>
        )}
      </div>

      {/* 6. Bottom Previous / Next Order Navigation */}
      <div className="flex items-center justify-between gap-3 rounded-[12px] border border-[#E8EAEF] dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 py-3.5">
        {prevOrder ? (
          <Link
            href={`/admin/orders/${prevOrder._id}`}
            className="inline-flex items-center gap-3 px-5 py-3 rounded-[6px] border border-[#E8EAEF] dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-slate-500" />
            <div className="text-left">
              <p className="text-sm font-bold text-slate-900 dark:text-zinc-100">Previous</p>
              <p className="text-[11.5px] font-mono text-slate-500">
                ORDER #{prevOrder.orderNumber}
              </p>
            </div>
          </Link>
        ) : (
          <div className="inline-flex items-center gap-3 px-5 py-3 rounded-[6px] border border-[#E8EAEF] dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/50 text-slate-400 opacity-70 cursor-not-allowed">
            <ArrowLeft className="w-4 h-4" />
            <div className="text-left">
              <p className="text-sm font-semibold">Previous</p>
              <p className="text-[11.5px] font-mono">NO PREVIOUS</p>
            </div>
          </div>
        )}

        {nextOrder ? (
          <Link
            href={`/admin/orders/${nextOrder._id}`}
            className="inline-flex items-center gap-3 px-5 py-3 rounded-[6px] bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
          >
            <div className="text-right">
              <p className="text-sm font-bold">Next</p>
              <p className="text-[11.5px] font-mono text-indigo-100">
                ORDER #{nextOrder.orderNumber}
              </p>
            </div>
            <ArrowRight className="w-4 h-4" />
          </Link>
        ) : (
          <div className="inline-flex items-center gap-3 px-5 py-3 rounded-[6px] border border-[#E8EAEF] dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-800 text-slate-400 opacity-70 cursor-not-allowed">
            <div className="text-right">
              <p className="text-sm font-semibold">Next</p>
              <p className="text-[11.5px] font-mono">NO NEXT</p>
            </div>
            <ArrowRight className="w-4 h-4" />
          </div>
        )}
      </div>

      {/* Modals */}
      <AdminModal
        open={editAddressOpen}
        onClose={() => setEditAddressOpen(false)}
        title="Edit Shipping Address"
        footer={
          <>
            <AdminButton variant="secondary" onClick={() => setEditAddressOpen(false)}>
              Cancel
            </AdminButton>
            <AdminButton
              loading={saving}
              onClick={async () => {
                const ok = await patchOrder(
                  { shippingAddress: addressDraft },
                  "Shipping address updated"
                );
                if (ok) setEditAddressOpen(false);
              }}
            >
              Save Address
            </AdminButton>
          </>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <AdminField label="Full Name">
            <input
              type="text"
              value={addressDraft.fullName}
              onChange={(e) => setAddressDraft({ ...addressDraft, fullName: e.target.value })}
              className="w-full h-9 px-3"
            />
          </AdminField>
          <AdminField label="Phone">
            <input
              type="text"
              value={addressDraft.phone}
              onChange={(e) => setAddressDraft({ ...addressDraft, phone: e.target.value })}
              className="w-full h-9 px-3"
            />
          </AdminField>
          <AdminField label="Street Address" className="sm:col-span-2">
            <input
              type="text"
              value={addressDraft.street}
              onChange={(e) => setAddressDraft({ ...addressDraft, street: e.target.value })}
              className="w-full h-9 px-3"
            />
          </AdminField>
          <AdminField label="Thana / City">
            <input
              type="text"
              value={addressDraft.city}
              onChange={(e) => setAddressDraft({ ...addressDraft, city: e.target.value })}
              className="w-full h-9 px-3"
            />
          </AdminField>
          <AdminField label="District / State">
            <input
              type="text"
              value={addressDraft.state}
              onChange={(e) => setAddressDraft({ ...addressDraft, state: e.target.value })}
              className="w-full h-9 px-3"
            />
          </AdminField>
          <AdminField label="Postal Code">
            <input
              type="text"
              value={addressDraft.postalCode}
              onChange={(e) => setAddressDraft({ ...addressDraft, postalCode: e.target.value })}
              className="w-full h-9 px-3"
            />
          </AdminField>
          <AdminField label="Country">
            <input
              type="text"
              value={addressDraft.country}
              onChange={(e) => setAddressDraft({ ...addressDraft, country: e.target.value })}
              className="w-full h-9 px-3"
            />
          </AdminField>
        </div>
      </AdminModal>

      <AdminModal
        open={paymentModalOpen}
        onClose={() => setPaymentModalOpen(false)}
        title="Record Manual / Partial Payment"
        subtitle={`Remaining balance: ${formatCurrency(financials.amountDue)}`}
        footer={
          <>
            <AdminButton variant="secondary" onClick={() => setPaymentModalOpen(false)}>
              Cancel
            </AdminButton>
            <AdminButton
              loading={saving}
              onClick={async () => {
                const ok = await patchOrder(
                  {
                    recordPayment: {
                      amount: Number(paymentDraft.amount),
                      method: paymentDraft.method,
                      reference: paymentDraft.reference,
                    },
                  },
                  "Payment recorded cleanly"
                );
                if (ok) {
                  setPaymentModalOpen(false);
                  setPaymentDraft({ amount: "", method: "cash", reference: "" });
                }
              }}
            >
              <Wallet className="w-3.5 h-3.5" />
              Save Payment
            </AdminButton>
          </>
        }
      >
        <div className="space-y-3 text-xs">
          <AdminField label="Amount">
            <input
              type="number"
              min={1}
              value={paymentDraft.amount}
              onChange={(e) => setPaymentDraft({ ...paymentDraft, amount: e.target.value })}
              placeholder={String(financials.amountDue)}
              className="w-full h-9 px-3"
            />
          </AdminField>
          <AdminField label="Method">
            <ModernSelect
              value={paymentDraft.method}
              onChange={(v: string) =>
                setPaymentDraft({ ...paymentDraft, method: v as any })
              }
              options={[
                { value: "cash", label: "Cash" },
                { value: "bank_transfer", label: "Bank Transfer" },
                { value: "bkash", label: "bKash" },
                { value: "nagad", label: "Nagad" },
                { value: "card", label: "Card" },
              ]}
            />
          </AdminField>
          <AdminField label="Reference / Receipt #">
            <input
              type="text"
              value={paymentDraft.reference}
              onChange={(e) => setPaymentDraft({ ...paymentDraft, reference: e.target.value })}
              placeholder="e.g. TXN-99201"
              className="w-full h-9 px-3"
            />
          </AdminField>
        </div>
      </AdminModal>

      <AdminModal
        open={refundModalOpen}
        onClose={() => setRefundModalOpen(false)}
        title="Process Order Refund"
        subtitle={`Max refundable: ${formatCurrency(financials.amountPaid - financials.refunded)}`}
        footer={
          <>
            <AdminButton variant="secondary" onClick={() => setRefundModalOpen(false)}>
              Cancel
            </AdminButton>
            <AdminButton
              variant="warning"
              loading={saving}
              onClick={async () => {
                const ok = await patchOrder(
                  { processRefund: { ...refundDraft, amount: Number(refundDraft.amount) } },
                  "Refund processed"
                );
                if (ok) setRefundModalOpen(false);
              }}
            >
              Confirm Refund
            </AdminButton>
          </>
        }
      >
        <div className="space-y-3 text-xs">
          <AdminField label="Refund Amount">
            <input
              type="number"
              min={1}
              value={refundDraft.amount}
              onChange={(e) => setRefundDraft({ ...refundDraft, amount: e.target.value })}
              className="w-full h-9 px-3"
            />
          </AdminField>
          <AdminField label="Reason">
            <input
              type="text"
              value={refundDraft.reason}
              onChange={(e) => setRefundDraft({ ...refundDraft, reason: e.target.value })}
              placeholder="Customer return / item damaged..."
              className="w-full h-9 px-3"
            />
          </AdminField>
          <AdminField label="Refund Transaction ID">
            <input
              type="text"
              value={refundDraft.transactionId}
              onChange={(e) => setRefundDraft({ ...refundDraft, transactionId: e.target.value })}
              placeholder="Optional gateway refund ref"
              className="w-full h-9 px-3"
            />
          </AdminField>
        </div>
      </AdminModal>

      <AdminModal
        open={cancelModalOpen}
        onClose={() => setCancelModalOpen(false)}
        title={`Cancel Order #${order.orderNumber}`}
        footer={
          <>
            <AdminButton variant="secondary" onClick={() => setCancelModalOpen(false)}>
              Keep Order
            </AdminButton>
            <AdminButton
              variant="danger"
              loading={saving}
              onClick={async () => {
                const ok = await patchOrder(
                  { cancelOrder: { reason: cancelReason || "Cancelled by admin" } },
                  "Order cancelled"
                );
                if (ok) setCancelModalOpen(false);
              }}
            >
              Confirm Cancellation
            </AdminButton>
          </>
        }
      >
        <AdminField label="Cancellation Reason">
          <textarea
            rows={3}
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="Reason for cancelling this order..."
            className="w-full p-2.5 text-xs"
          />
        </AdminField>
      </AdminModal>

      <CourierBookingModal
        open={shipmentModalOpen}
        onClose={() => setShipmentModalOpen(false)}
        order={order}
        onSuccess={async () => {
          const refreshed = await fetch(`/api/orders/${order._id}`, { cache: "no-store" });
          if (refreshed.ok) {
            const freshData = await refreshed.json();
            setOrder(freshData);
            if (freshData.auditLogs) setAuditLogs(freshData.auditLogs);
          }
        }}
      />
    </div>
  );
}
