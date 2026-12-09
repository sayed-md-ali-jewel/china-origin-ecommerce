"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Truck,
  Settings,
  Package,
  RefreshCw,
  Wallet,
  FileText,
  CheckCircle2,
  XCircle,
  Copy,
  ExternalLink,
  Search,
  Download,
  RotateCcw,
  Eye,
  PlugZap,
  Save,
  Loader2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { toast } from "sonner";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  AdminBadge,
  AdminButton,
  AdminEmptyState,
  AdminField,
  AdminModal,
  AdminStatCard,
} from "./ui/AdminUI";
import { ModernSelect } from "@/components/ui/ModernSelect";

type TabKey = "overview" | "shipments" | "settings" | "transactions" | "logs";

const STATUS_BADGE: Record<
  string,
  "warning" | "info" | "indigo" | "success" | "danger" | "neutral"
> = {
  pending: "warning",
  booked: "info",
  picked_up: "indigo",
  in_transit: "indigo",
  out_for_delivery: "indigo",
  delivered: "success",
  partial_delivered: "warning",
  cancelled: "danger",
  returned: "danger",
  on_hold: "warning",
  failed: "danger",
};

export default function AdminCourierClient() {
  const [tab, setTab] = useState<TabKey>("overview");

  // Overview / Shipments state
  const [stats, setStats] = useState<any>({
    totalShipments: 0,
    steadfastCount: 0,
    pathaoCount: 0,
    booked: 0,
    pending: 0,
    pickedUp: 0,
    inTransit: 0,
    delivered: 0,
    partialDelivered: 0,
    cancelled: 0,
    returned: 0,
    failedBookings: 0,
    totalCodAmount: 0,
    totalDeliveryCharges: 0,
  });
  const [shipments, setShipments] = useState<any[]>([]);
  const [shipmentsTotal, setShipmentsTotal] = useState(0);
  const [shipPage, setShipPage] = useState(1);
  const [shipTotalPages, setShipTotalPages] = useState(1);
  const [shipLoading, setShipLoading] = useState(true);
  const [shipQuery, setShipQuery] = useState("");
  const [shipProvider, setShipProvider] = useState("all");
  const [shipStatus, setShipStatus] = useState("all");
  const [shipPaymentStatus, setShipPaymentStatus] = useState("all");
  const [shipFrom, setShipFrom] = useState("");
  const [shipTo, setShipTo] = useState("");
  const [selectedShipment, setSelectedShipment] = useState<any | null>(null);
  const [returnModalShipment, setReturnModalShipment] = useState<any | null>(null);
  const [returnReason, setReturnReason] = useState("");
  const [syncingAll, setSyncingAll] = useState(false);
  const [refreshingId, setRefreshingId] = useState<string | null>(null);
  const [sfBalance, setSfBalance] = useState<number | null>(null);

  // Settings state
  const [cfgLoading, setCfgLoading] = useState(false);
  const [savingCfg, setSavingCfg] = useState(false);
  const [testingProvider, setTestingProvider] = useState<string | null>(null);
  const [pathaoStores, setPathaoStores] = useState<any[]>([]);
  const [sfForm, setSfForm] = useState({
    enabled: false,
    baseUrl: "https://portal.packzy.com/api/v1",
    apiKey: "",
    secretKey: "",
    apiKeyMasked: "",
    secretKeyMasked: "",
    hasApiKey: false,
    hasSecret: false,
    connectionStatus: "untested",
    connectionMessage: "",
    autoBooking: false,
    autoStatusSync: true,
  });
  const [ptForm, setPtForm] = useState({
    enabled: false,
    sandbox: true,
    baseUrl: "https://courier-api-sandbox.pathao.com",
    clientId: "",
    clientSecret: "",
    username: "",
    password: "",
    storeId: "",
    clientIdMasked: "",
    clientSecretMasked: "",
    hasClientId: false,
    hasSecret: false,
    hasPassword: false,
    hasAccessToken: false,
    tokenExpiry: "",
    connectionStatus: "untested",
    connectionMessage: "",
    autoBooking: false,
    autoStatusSync: true,
  });

  // Transactions state
  const [transactions, setTransactions] = useState<any[]>([]);
  const [txLoading, setTxLoading] = useState(false);
  const [syncingPayments, setSyncingPayments] = useState(false);

  // Logs state
  const [logs, setLogs] = useState<any[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const [logProvider, setLogProvider] = useState("all");
  const [logSuccess, setLogSuccess] = useState("all");

  const loadShipments = useCallback(async () => {
    setShipLoading(true);
    try {
      const qs = new URLSearchParams({
        page: String(shipPage),
        limit: "15",
        ...(shipProvider !== "all" ? { provider: shipProvider } : {}),
        ...(shipStatus !== "all" ? { status: shipStatus } : {}),
        ...(shipPaymentStatus !== "all" ? { paymentStatus: shipPaymentStatus } : {}),
        ...(shipQuery.trim() ? { q: shipQuery.trim() } : {}),
        ...(shipFrom ? { from: shipFrom } : {}),
        ...(shipTo ? { to: shipTo } : {}),
      });
      const res = await fetch(`/api/courier/shipments?${qs.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (res.ok) {
        setShipments(data.shipments || []);
        if (data.stats) setStats(data.stats);
        setShipmentsTotal(data.pagination?.total || 0);
        setShipTotalPages(data.pagination?.totalPages || 1);
      }
    } catch {
      // Ignore
    } finally {
      setShipLoading(false);
    }
  }, [shipPage, shipProvider, shipStatus, shipPaymentStatus, shipQuery, shipFrom, shipTo]);

  const loadConfigs = useCallback(async () => {
    setCfgLoading(true);
    try {
      const res = await fetch("/api/admin/courier/config", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data.steadfast) {
          setSfForm((p) => ({
            ...p,
            ...data.steadfast,
            apiKey: "",
            secretKey: "",
          }));
        }
        if (data.pathao) {
          setPtForm((p) => ({
            ...p,
            ...data.pathao,
            clientId: "",
            clientSecret: "",
            password: "",
          }));
        }
      }
    } finally {
      setCfgLoading(false);
    }
  }, []);

  const loadBalance = useCallback(async () => {
    try {
      const res = await fetch("/api/courier/balance", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data.steadfast?.supported) {
          setSfBalance(data.steadfast.currentBalance);
        }
      }
    } catch {
      // Steadfast not configured yet
    }
  }, []);

  const loadTransactions = useCallback(async () => {
    setTxLoading(true);
    try {
      const res = await fetch("/api/courier/transactions", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setTransactions(data.transactions || []);
      }
    } finally {
      setTxLoading(false);
    }
  }, []);

  const loadLogs = useCallback(async () => {
    setLogsLoading(true);
    try {
      const qs = new URLSearchParams({
        ...(logProvider !== "all" ? { provider: logProvider } : {}),
        ...(logSuccess !== "all" ? { success: logSuccess } : {}),
      });
      const res = await fetch(`/api/courier/logs?${qs.toString()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        setLogs(data.logs || []);
      }
    } finally {
      setLogsLoading(false);
    }
  }, [logProvider, logSuccess]);

  useEffect(() => {
    loadShipments();
    loadBalance();
  }, [loadShipments, loadBalance]);

  useEffect(() => {
    if (tab === "settings") loadConfigs();
    if (tab === "transactions") loadTransactions();
    if (tab === "logs") loadLogs();
  }, [tab, loadConfigs, loadTransactions, loadLogs]);

  const handleSyncAll = async () => {
    setSyncingAll(true);
    try {
      const res = await fetch("/api/courier/sync", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Sync failed");
      toast.success(`Synced ${data.synced || 0} shipment(s)`);
      loadShipments();
    } catch (err: any) {
      toast.error(err.message || "Sync failed");
    } finally {
      setSyncingAll(false);
    }
  };

  const handleRefreshOne = async (shipmentId: string) => {
    setRefreshingId(shipmentId);
    try {
      const res = await fetch("/api/courier/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shipmentId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Refresh failed");
      toast.success(`Status: ${data.shipment?.courierStatus || "Updated"}`);
      loadShipments();
    } catch (err: any) {
      toast.error(err.message || "Failed to refresh status");
    } finally {
      setRefreshingId(null);
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCfg(true);
    try {
      const res = await fetch("/api/admin/courier/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          steadfast: {
            enabled: sfForm.enabled,
            baseUrl: sfForm.baseUrl,
            autoBooking: sfForm.autoBooking,
            autoStatusSync: sfForm.autoStatusSync,
            ...(sfForm.apiKey.trim() ? { apiKey: sfForm.apiKey.trim() } : {}),
            ...(sfForm.secretKey.trim() ? { secretKey: sfForm.secretKey.trim() } : {}),
          },
          pathao: {
            enabled: ptForm.enabled,
            sandbox: ptForm.sandbox,
            baseUrl: ptForm.baseUrl,
            username: ptForm.username,
            storeId: ptForm.storeId,
            autoBooking: ptForm.autoBooking,
            autoStatusSync: ptForm.autoStatusSync,
            ...(ptForm.clientId.trim() ? { clientId: ptForm.clientId.trim() } : {}),
            ...(ptForm.clientSecret.trim()
              ? { clientSecret: ptForm.clientSecret.trim() }
              : {}),
            ...(ptForm.password.trim() ? { password: ptForm.password.trim() } : {}),
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save configuration");
      toast.success("Encrypted courier settings saved");
      await loadConfigs();
    } catch (err: any) {
      toast.error(err.message || "Could not save settings");
    } finally {
      setSavingCfg(false);
    }
  };

  const handleTestConnection = async (provider: "steadfast" | "pathao") => {
    setTestingProvider(provider);
    try {
      const res = await fetch("/api/courier/test-connection", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider }),
      });
      const data = await res.json();
      if (data.connected) {
        toast.success(data.message || `${provider.toUpperCase()} connected`);
        if (provider === "pathao" && Array.isArray(data.stores)) {
          setPathaoStores(data.stores);
        }
      } else {
        toast.error(data.message || `${provider.toUpperCase()} connection failed`);
      }
      await loadConfigs();
    } catch (err: any) {
      toast.error(err.message || "Connection test failed");
    } finally {
      setTestingProvider(null);
    }
  };

  const handleExportCsv = () => {
    if (!shipments.length) return;
    const header = [
      "Order Number",
      "Provider",
      "Consignment ID",
      "Tracking Code",
      "Recipient",
      "Phone",
      "COD Amount",
      "Delivery Charge",
      "Status",
      "Booked At",
    ];
    const rows = shipments.map((s) => [
      s.orderNumber,
      s.courierProvider,
      s.consignmentId,
      s.trackingCode,
      s.recipientName,
      s.recipientPhone,
      s.codAmount,
      s.deliveryCharge,
      s.currentStatus,
      s.bookedAt ? new Date(s.bookedAt).toISOString() : "",
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `courier-shipments-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Top Navigation Tabs + Global Sync */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1.5 bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[10px] p-1.5">
          {[
            { key: "overview", label: "Dashboard", icon: Truck },
            { key: "shipments", label: `Shipments (${stats.totalShipments})`, icon: Package },
            { key: "settings", label: "API Settings", icon: Settings },
            { key: "transactions", label: "Transactions", icon: Wallet },
            { key: "logs", label: "API Logs", icon: FileText },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key as TabKey)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 !rounded-[5px] text-xs font-semibold transition-colors ${
                  active
                    ? "bg-indigo-600 text-white"
                    : "text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800"
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <AdminButton
          size="sm"
          loading={syncingAll}
          onClick={handleSyncAll}
          className="h-9 px-4 !rounded-[5px]"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Sync Pending Statuses
        </AdminButton>
      </div>

      {/* 1. OVERVIEW / DASHBOARD */}
      {tab === "overview" && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <AdminStatCard
              label="Total Shipments"
              value={String(stats.totalShipments)}
              subtext={`Steadfast: ${stats.steadfastCount} • Pathao: ${stats.pathaoCount}`}
              icon={<Package className="w-4 h-4" />}
              tone="indigo"
            />
            <AdminStatCard
              label="In Transit / Picked"
              value={String((stats.inTransit || 0) + (stats.pickedUp || 0) + (stats.booked || 0))}
              subtext={`Booked: ${stats.booked} • In Transit: ${stats.inTransit}`}
              icon={<Truck className="w-4 h-4" />}
              tone="amber"
            />
            <AdminStatCard
              label="Delivered / Returned"
              value={`${stats.delivered} / ${stats.returned}`}
              subtext={`Partial: ${stats.partialDelivered} • Cancelled: ${stats.cancelled}`}
              icon={<CheckCircle2 className="w-4 h-4" />}
              tone="emerald"
            />
            <AdminStatCard
              label="Total COD Value"
              value={formatCurrency(stats.totalCodAmount || 0)}
              subtext={
                sfBalance !== null
                  ? `Steadfast Balance: ${formatCurrency(sfBalance)}`
                  : `Delivery Charges: ${formatCurrency(stats.totalDeliveryCharges || 0)}`
              }
              icon={<Wallet className="w-4 h-4" />}
              tone="slate"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: "Booked", val: stats.booked, dot: "bg-sky-500" },
              { label: "Pending", val: stats.pending, dot: "bg-amber-500" },
              { label: "Picked Up", val: stats.pickedUp, dot: "bg-indigo-500" },
              { label: "In Transit", val: stats.inTransit, dot: "bg-violet-500" },
              { label: "Delivered", val: stats.delivered, dot: "bg-emerald-500" },
              { label: "Failed", val: stats.failedBookings, dot: "bg-rose-500" },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-[10px] border border-[#E8EAEF] dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 hover:border-slate-300 dark:hover:border-zinc-700 transition-colors"
              >
                <div className="flex items-center gap-1.5">
                  <span className={`h-2 w-2 rounded-full ${item.dot}`} />
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                    {item.label}
                  </p>
                </div>
                <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1.5 tabular-nums">
                  {item.val || 0}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. SHIPMENTS TABLE */}
      {tab === "shipments" && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[10px] p-4 flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[220px] rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 focus-within:border-indigo-600 transition-colors">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={shipQuery}
                onChange={(e) => {
                  setShipPage(1);
                  setShipQuery(e.target.value);
                }}
                placeholder="Search order #, CID, tracking code, phone..."
                className="h-9 w-full !bg-transparent !border-0 !ring-0 pl-8 pr-3 text-xs text-slate-900 dark:text-zinc-100 focus:!outline-none"
              />
            </div>

            <div className="w-36">
              <ModernSelect
                value={shipProvider}
                onChange={(v) => {
                  setShipPage(1);
                  setShipProvider(v);
                }}
                triggerClassName="h-9 !rounded-[5px]"
                options={[
                  { value: "all", label: "All Couriers" },
                  { value: "steadfast", label: "Steadfast" },
                  { value: "pathao", label: "Pathao" },
                ]}
              />
            </div>

            <div className="w-40">
              <ModernSelect
                value={shipStatus}
                onChange={(v) => {
                  setShipPage(1);
                  setShipStatus(v);
                }}
                triggerClassName="h-9 !rounded-[5px]"
                options={[
                  { value: "all", label: "All Statuses" },
                  { value: "booked", label: "Booked" },
                  { value: "picked_up", label: "Picked Up" },
                  { value: "in_transit", label: "In Transit" },
                  { value: "delivered", label: "Delivered" },
                  { value: "partial_delivered", label: "Partial Delivered" },
                  { value: "returned", label: "Returned" },
                  { value: "cancelled", label: "Cancelled" },
                  { value: "failed", label: "Failed" },
                ]}
              />
            </div>

            <div className="w-36">
              <ModernSelect
                value={shipPaymentStatus}
                onChange={(v) => {
                  setShipPage(1);
                  setShipPaymentStatus(v);
                }}
                triggerClassName="h-9 !rounded-[5px]"
                options={[
                  { value: "all", label: "All Payments" },
                  { value: "paid", label: "Paid" },
                  { value: "pending", label: "Pending" },
                  { value: "partial", label: "Partial" },
                ]}
              />
            </div>

            <input
              type="date"
              value={shipFrom}
              onChange={(e) => setShipFrom(e.target.value)}
              className="h-9 rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 text-xs"
            />
            <input
              type="date"
              value={shipTo}
              onChange={(e) => setShipTo(e.target.value)}
              className="h-9 rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 text-xs"
            />

            <AdminButton
              size="sm"
              variant="secondary"
              onClick={handleExportCsv}
              className="h-9 px-3.5 !rounded-[5px]"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </AdminButton>
          </div>

          {shipLoading ? (
            <div className="py-16 text-center text-xs text-slate-500">
              <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2" />
              Loading shipments...
            </div>
          ) : shipments.length === 0 ? (
            <AdminEmptyState
              icon={<Package className="w-5 h-5" />}
              title="No courier shipments found"
              description="Book a parcel from Order Details or Bulk Booking to see shipments here."
            />
          ) : (
            <div className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[10px] overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="bg-slate-50/80 dark:bg-zinc-950/60 border-b border-slate-200 dark:border-zinc-800 text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-4">Order</th>
                    <th className="py-3 px-4">Courier</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Consignment / Tracking</th>
                    <th className="py-3 px-4 text-right">COD</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Booked</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                  {shipments.map((s) => {
                    const trackUrl =
                      s.courierProvider === "steadfast"
                        ? `https://steadfast.com.bd/t/${s.trackingCode}`
                        : `https://merchant.pathao.com/tracking?consignment_id=${s.consignmentId}`;
                    return (
                      <tr key={s._id} className="hover:bg-slate-50/60 dark:hover:bg-zinc-800/40">
                        <td className="py-3 px-4 font-mono font-bold">
                          <Link
                            href={`/admin/orders/${s.orderId?._id || s.orderId}`}
                            className="text-indigo-600 hover:underline"
                          >
                            #{s.orderNumber}
                          </Link>
                        </td>
                        <td className="py-3 px-4 uppercase font-semibold">
                          {s.courierProvider}
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {s.recipientName}
                          </p>
                          <p className="text-[11px] text-slate-500 font-mono">
                            {s.recipientPhone}
                          </p>
                        </td>
                        <td className="py-3 px-4 font-mono text-[11px]">
                          <p>CID: {s.consignmentId || "—"}</p>
                          <div className="flex items-center gap-1 text-slate-500">
                            <span>TRK: {s.trackingCode || "—"}</span>
                            {s.trackingCode && (
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard.writeText(s.trackingCode);
                                  toast.success("Tracking code copied");
                                }}
                                title="Copy tracking code"
                              >
                                <Copy className="w-3 h-3 hover:text-indigo-600" />
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-semibold tabular-nums">
                          {formatCurrency(s.codAmount || 0)}
                        </td>
                        <td className="py-3 px-4">
                          <AdminBadge variant={STATUS_BADGE[s.currentStatus] || "neutral"} dot>
                            {s.currentStatus.replace(/_/g, " ").toUpperCase()}
                          </AdminBadge>
                          <p className="text-[10px] text-slate-400 mt-0.5">
                            {s.courierStatus}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-[11px] text-slate-500">
                          {formatDate(s.bookedAt)}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => setSelectedShipment(s)}
                              title="View details & tracking history"
                              className="p-1.5 rounded border border-slate-200 dark:border-zinc-700 hover:bg-slate-100"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={refreshingId === s._id}
                              onClick={() => handleRefreshOne(s._id)}
                              title="Refresh status from courier"
                              className="p-1.5 rounded border border-slate-200 dark:border-zinc-700 hover:bg-slate-100 disabled:opacity-50"
                            >
                              <RefreshCw
                                className={`w-3.5 h-3.5 ${
                                  refreshingId === s._id ? "animate-spin" : ""
                                }`}
                              />
                            </button>
                            <a
                              href={trackUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Open courier tracking page"
                              className="p-1.5 rounded border border-slate-200 dark:border-zinc-700 hover:bg-slate-100"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                            {s.courierProvider === "steadfast" && (
                              <button
                                type="button"
                                onClick={() => {
                                  setReturnReason("");
                                  setReturnModalShipment(s);
                                }}
                                title="Request return"
                                className="p-1.5 rounded border border-slate-200 dark:border-zinc-700 hover:bg-rose-50 hover:text-rose-600"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 dark:border-zinc-800 text-xs text-slate-500">
                <span>
                  Showing {shipments.length} of {shipmentsTotal} shipment(s)
                </span>
                <div className="flex items-center gap-1.5">
                  <AdminButton
                    size="sm"
                    variant="secondary"
                    disabled={shipPage <= 1}
                    onClick={() => setShipPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </AdminButton>
                  <span className="px-2">
                    Page {shipPage} / {shipTotalPages}
                  </span>
                  <AdminButton
                    size="sm"
                    variant="secondary"
                    disabled={shipPage >= shipTotalPages}
                    onClick={() => setShipPage((p) => Math.min(shipTotalPages, p + 1))}
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </AdminButton>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3. SETTINGS TAB */}
      {tab === "settings" && (
        <form onSubmit={handleSaveConfig} className="w-full space-y-5">
          {cfgLoading ? (
            <div className="py-12 text-center text-xs text-slate-500">
              <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-indigo-600" />
              Loading encrypted courier settings...
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Steadfast Card */}
              <div className="rounded-[10px] border border-[#E8EAEF] bg-white p-6 space-y-5 dark:border-zinc-800 dark:bg-zinc-900">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3.5 dark:border-zinc-800">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400">
                      <Truck className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Steadfast Courier
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        {sfForm.connectionMessage || `Status: ${sfForm.connectionStatus}`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <AdminBadge
                      variant={sfForm.connectionStatus === "connected" ? "success" : "neutral"}
                      dot
                    >
                      {sfForm.connectionStatus.toUpperCase()}
                    </AdminBadge>
                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={sfForm.enabled}
                        onChange={(e) =>
                          setSfForm((p) => ({ ...p, enabled: e.target.checked }))
                        }
                        className="h-4 w-4 accent-indigo-600"
                      />
                      Enabled
                    </label>
                  </div>
                </div>

                <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-indigo-600 transition-colors">
                  <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                    API Base URL
                  </label>
                  <input
                    type="url"
                    value={sfForm.baseUrl}
                    onChange={(e) => setSfForm((p) => ({ ...p, baseUrl: e.target.value }))}
                    className="h-11 w-full !bg-transparent !border-0 !ring-0 px-3 text-xs text-slate-900 dark:text-zinc-100 focus:!outline-none"
                  />
                </div>

                <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-indigo-600 transition-colors">
                  <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                    API Key {sfForm.hasApiKey ? `(Saved: ${sfForm.apiKeyMasked})` : ""}
                  </label>
                  <input
                    type="password"
                    value={sfForm.apiKey}
                    onChange={(e) => setSfForm((p) => ({ ...p, apiKey: e.target.value }))}
                    placeholder={
                      sfForm.hasApiKey
                        ? "Leave blank to keep existing API Key"
                        : "Enter Steadfast API Key"
                    }
                    className="h-11 w-full !bg-transparent !border-0 !ring-0 px-3 text-xs font-mono text-slate-900 dark:text-zinc-100 focus:!outline-none"
                  />
                </div>

                <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-indigo-600 transition-colors">
                  <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                    Secret Key {sfForm.hasSecret ? `(Saved: ${sfForm.secretKeyMasked})` : ""}
                  </label>
                  <input
                    type="password"
                    value={sfForm.secretKey}
                    onChange={(e) =>
                      setSfForm((p) => ({ ...p, secretKey: e.target.value }))
                    }
                    placeholder={
                      sfForm.hasSecret
                        ? "Leave blank to keep existing Secret Key"
                        : "Enter Steadfast Secret Key"
                    }
                    className="h-11 w-full !bg-transparent !border-0 !ring-0 px-3 text-xs font-mono text-slate-900 dark:text-zinc-100 focus:!outline-none"
                  />
                </div>

                <div className="flex items-center justify-between pt-1">
                  <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-zinc-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={sfForm.autoStatusSync}
                      onChange={(e) =>
                        setSfForm((p) => ({ ...p, autoStatusSync: e.target.checked }))
                      }
                      className="h-3.5 w-3.5 accent-indigo-600"
                    />
                    Auto-sync shipment statuses
                  </label>
                  <AdminButton
                    type="button"
                    size="sm"
                    variant="secondary"
                    loading={testingProvider === "steadfast"}
                    onClick={() => handleTestConnection("steadfast")}
                    className="h-9 px-3.5 !rounded-[5px]"
                  >
                    <PlugZap className="w-3.5 h-3.5" />
                    Test Connection
                  </AdminButton>
                </div>
              </div>

              {/* Pathao Card */}
              <div className="rounded-[10px] border border-[#E8EAEF] bg-white p-6 space-y-5 dark:border-zinc-800 dark:bg-zinc-900">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3.5 dark:border-zinc-800">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400">
                      <Package className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Pathao Courier
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        {ptForm.connectionMessage || `Status: ${ptForm.connectionStatus}`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <AdminBadge
                      variant={ptForm.connectionStatus === "connected" ? "success" : "neutral"}
                      dot
                    >
                      {ptForm.connectionStatus.toUpperCase()}
                    </AdminBadge>
                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={ptForm.enabled}
                        onChange={(e) =>
                          setPtForm((p) => ({ ...p, enabled: e.target.checked }))
                        }
                        className="h-4 w-4 accent-indigo-600"
                      />
                      Enabled
                    </label>
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-[6px] bg-slate-50/80 dark:bg-zinc-950/50 px-3 py-2 text-xs">
                  <label className="inline-flex items-center gap-2 font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={ptForm.sandbox}
                      onChange={(e) => {
                        const sb = e.target.checked;
                        setPtForm((p) => ({
                          ...p,
                          sandbox: sb,
                          baseUrl: sb
                            ? "https://courier-api-sandbox.pathao.com"
                            : "https://api-hermes.pathao.com",
                        }));
                      }}
                      className="h-4 w-4 accent-indigo-600"
                    />
                    Sandbox Mode ({ptForm.sandbox ? "Testing" : "Production"})
                  </label>
                  {ptForm.hasAccessToken && (
                    <span className="text-[11px] text-emerald-600 font-semibold">
                      OAuth Token Active
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-indigo-600 transition-colors">
                    <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                      Client ID {ptForm.hasClientId ? `(${ptForm.clientIdMasked})` : ""}
                    </label>
                    <input
                      type="password"
                      value={ptForm.clientId}
                      onChange={(e) =>
                        setPtForm((p) => ({ ...p, clientId: e.target.value }))
                      }
                      placeholder={ptForm.hasClientId ? "Keep existing" : "Pathao Client ID"}
                      className="h-11 w-full !bg-transparent !border-0 !ring-0 px-3 text-xs font-mono text-slate-900 dark:text-zinc-100 focus:!outline-none"
                    />
                  </div>

                  <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-indigo-600 transition-colors">
                    <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                      Client Secret {ptForm.hasSecret ? `(${ptForm.clientSecretMasked})` : ""}
                    </label>
                    <input
                      type="password"
                      value={ptForm.clientSecret}
                      onChange={(e) =>
                        setPtForm((p) => ({ ...p, clientSecret: e.target.value }))
                      }
                      placeholder={
                        ptForm.hasSecret ? "Keep existing" : "Pathao Client Secret"
                      }
                      className="h-11 w-full !bg-transparent !border-0 !ring-0 px-3 text-xs font-mono text-slate-900 dark:text-zinc-100 focus:!outline-none"
                    />
                  </div>

                  <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-indigo-600 transition-colors">
                    <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                      Merchant Username (Email)
                    </label>
                    <input
                      type="text"
                      value={ptForm.username}
                      onChange={(e) =>
                        setPtForm((p) => ({ ...p, username: e.target.value }))
                      }
                      placeholder="merchant@example.com"
                      className="h-11 w-full !bg-transparent !border-0 !ring-0 px-3 text-xs text-slate-900 dark:text-zinc-100 focus:!outline-none"
                    />
                  </div>

                  <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-indigo-600 transition-colors">
                    <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                      Password {ptForm.hasPassword ? "(Saved)" : ""}
                    </label>
                    <input
                      type="password"
                      value={ptForm.password}
                      onChange={(e) =>
                        setPtForm((p) => ({ ...p, password: e.target.value }))
                      }
                      placeholder={
                        ptForm.hasPassword ? "Keep existing password" : "Enter password"
                      }
                      className="h-11 w-full !bg-transparent !border-0 !ring-0 px-3 text-xs font-mono text-slate-900 dark:text-zinc-100 focus:!outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                  <div className="relative flex-1">
                    <span className="pointer-events-none absolute -top-2 left-2.5 z-10 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                      Default Store ID
                    </span>
                    {pathaoStores.length > 0 ? (
                      <ModernSelect
                        value={ptForm.storeId}
                        onChange={(v) => setPtForm((p) => ({ ...p, storeId: v }))}
                        className="w-full"
                        triggerClassName="w-full h-11 !rounded-[5px] border-slate-200 dark:border-zinc-700"
                        options={pathaoStores.map((s) => ({
                          value: String(s.store_id),
                          label: `${s.store_name} (ID: ${s.store_id})`,
                        }))}
                      />
                    ) : (
                      <div className="rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-indigo-600 transition-colors">
                        <input
                          type="text"
                          value={ptForm.storeId}
                          onChange={(e) =>
                            setPtForm((p) => ({ ...p, storeId: e.target.value }))
                          }
                          placeholder="e.g. 131257"
                          className="h-11 w-full !bg-transparent !border-0 !ring-0 px-3 text-xs font-mono text-slate-900 dark:text-zinc-100 focus:!outline-none"
                        />
                      </div>
                    )}
                  </div>
                  <AdminButton
                    type="button"
                    size="sm"
                    variant="secondary"
                    loading={testingProvider === "pathao"}
                    onClick={() => handleTestConnection("pathao")}
                    className="h-11 px-4 !rounded-[5px] whitespace-nowrap"
                  >
                    <PlugZap className="w-3.5 h-3.5" />
                    Test &amp; Load Stores
                  </AdminButton>
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <AdminButton type="submit" loading={savingCfg} className="h-10 px-6 !rounded-[5px]">
              <Save className="w-3.5 h-3.5" />
              Save Encrypted Courier Settings
            </AdminButton>
          </div>
        </form>
      )}

      {/* 4. TRANSACTIONS TAB */}
      {tab === "transactions" && (
        <div className="space-y-4">
          <div className="rounded-[10px] border border-[#E8EAEF] bg-white px-5 py-3.5 flex flex-wrap justify-between items-center gap-3 dark:border-zinc-800 dark:bg-zinc-900">
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              Courier COD settlements, delivery charges, and Steadfast payouts.
            </p>
            <AdminButton
              size="sm"
              loading={syncingPayments}
              className="h-9 px-4 !rounded-[5px]"
              onClick={async () => {
                setSyncingPayments(true);
                try {
                  const res = await fetch("/api/courier/transactions", { method: "POST" });
                  const data = await res.json();
                  if (!res.ok) throw new Error(data.error || "Sync failed");
                  toast.success(`Synced ${data.synced || 0} Steadfast payout(s)`);
                  loadTransactions();
                } catch (err: any) {
                  toast.error(err.message || "Could not sync payouts");
                } finally {
                  setSyncingPayments(false);
                }
              }}
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Sync Steadfast Payments
            </AdminButton>
          </div>

          {txLoading ? (
            <div className="py-12 text-center text-xs text-slate-500">
              <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2" />
              Loading transactions...
            </div>
          ) : transactions.length === 0 ? (
            <AdminEmptyState
              icon={<Wallet className="w-5 h-5" />}
              title="No courier transactions yet"
              description="Transactions are recorded automatically on booking, delivery COD reconciliation, and payout sync."
            />
          ) : (
            <div className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[10px] overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="bg-slate-50/80 dark:bg-zinc-950/60 border-b border-slate-200 dark:border-zinc-800 text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-4">Payment ID</th>
                    <th className="py-3 px-4">Courier</th>
                    <th className="py-3 px-4">Order</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                  {transactions.map((tx) => (
                    <tr key={tx._id}>
                      <td className="py-3 px-4 font-mono">{tx.paymentId}</td>
                      <td className="py-3 px-4 uppercase font-semibold">
                        {tx.courierProvider}
                      </td>
                      <td className="py-3 px-4 font-mono">
                        {tx.orderNumber ? `#${tx.orderNumber}` : "—"}
                      </td>
                      <td className="py-3 px-4 capitalize">
                        {String(tx.transactionType || "").replace(/_/g, " ")}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold tabular-nums">
                        {formatCurrency(tx.transactionAmount || 0)}
                      </td>
                      <td className="py-3 px-4">
                        <AdminBadge
                          variant={tx.paymentStatus === "settled" ? "success" : "warning"}
                        >
                          {tx.paymentStatus.toUpperCase()}
                        </AdminBadge>
                      </td>
                      <td className="py-3 px-4 text-slate-500">
                        {formatDate(tx.transactionDate)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* 5. API LOGS TAB */}
      {tab === "logs" && (
        <div className="space-y-4">
          <div className="rounded-[10px] border border-[#E8EAEF] bg-white px-4 py-3 flex flex-wrap items-center gap-3 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="w-40">
              <ModernSelect
                value={logProvider}
                onChange={setLogProvider}
                triggerClassName="h-9 !rounded-[5px]"
                options={[
                  { value: "all", label: "All Couriers" },
                  { value: "steadfast", label: "Steadfast" },
                  { value: "pathao", label: "Pathao" },
                ]}
              />
            </div>
            <div className="w-40">
              <ModernSelect
                value={logSuccess}
                onChange={setLogSuccess}
                triggerClassName="h-9 !rounded-[5px]"
                options={[
                  { value: "all", label: "All Outcomes" },
                  { value: "true", label: "Success Only" },
                  { value: "false", label: "Failed Only" },
                ]}
              />
            </div>
            <AdminButton
              size="sm"
              variant="secondary"
              onClick={loadLogs}
              className="h-9 px-3.5 !rounded-[5px]"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh Logs
            </AdminButton>
          </div>

          {logsLoading ? (
            <div className="py-12 text-center text-xs text-slate-500">
              <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2" />
              Loading API logs...
            </div>
          ) : logs.length === 0 ? (
            <AdminEmptyState
              icon={<FileText className="w-5 h-5" />}
              title="No courier API logs recorded yet"
              description="All Steadfast and Pathao API calls are logged automatically with secrets redacted."
            />
          ) : (
            <div className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[10px] overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="bg-slate-50/80 dark:bg-zinc-950/60 border-b border-slate-200 dark:border-zinc-800 text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-4">Time</th>
                    <th className="py-3 px-4">Courier</th>
                    <th className="py-3 px-4">Method &amp; Endpoint</th>
                    <th className="py-3 px-4">HTTP</th>
                    <th className="py-3 px-4">Duration</th>
                    <th className="py-3 px-4">Outcome / Error</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                  {logs.map((lg) => (
                    <tr key={lg._id}>
                      <td className="py-2.5 px-4 text-[11px] text-slate-500 whitespace-nowrap">
                        {formatDate(lg.createdAt)}
                      </td>
                      <td className="py-2.5 px-4 uppercase font-semibold">
                        {lg.courierProvider}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-[11px]">
                        <span className="font-bold">{lg.method}</span> {lg.endpoint}
                      </td>
                      <td className="py-2.5 px-4 font-mono">{lg.httpStatus || "ERR"}</td>
                      <td className="py-2.5 px-4 font-mono">{lg.duration}ms</td>
                      <td className="py-2.5 px-4">
                        {lg.success ? (
                          <span className="inline-flex items-center gap-1 text-emerald-600 font-semibold">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Success
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-rose-600">
                            <XCircle className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate max-w-[260px]">
                              {lg.errorMessage || "Failed"}
                            </span>
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Shipment Details & Tracking History Modal */}
      <AdminModal
        open={Boolean(selectedShipment)}
        onClose={() => setSelectedShipment(null)}
        title={`Shipment #${selectedShipment?.orderNumber || ""}`}
        subtitle={`${selectedShipment?.courierProvider?.toUpperCase() || ""} • CID: ${
          selectedShipment?.consignmentId || "—"
        }`}
        footer={
          <AdminButton variant="secondary" onClick={() => setSelectedShipment(null)}>
            Close
          </AdminButton>
        }
      >
        {selectedShipment && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 rounded-lg border border-slate-200 dark:border-zinc-800 p-3">
              <div>
                <p className="text-slate-400">Recipient</p>
                <p className="font-semibold">{selectedShipment.recipientName}</p>
                <p className="font-mono text-slate-500">{selectedShipment.recipientPhone}</p>
              </div>
              <div>
                <p className="text-slate-400">COD / Charge</p>
                <p className="font-semibold">
                  COD: {formatCurrency(selectedShipment.codAmount || 0)}
                </p>
                <p className="text-slate-500">
                  Fee: {formatCurrency(selectedShipment.deliveryCharge || 0)}
                </p>
              </div>
              <div className="col-span-2">
                <p className="text-slate-400">Address</p>
                <p>{selectedShipment.recipientAddress}</p>
              </div>
            </div>

            <div>
              <p className="font-bold uppercase tracking-wider text-[11px] text-slate-500 mb-2">
                Tracking History
              </p>
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {(selectedShipment.trackingHistory || []).map((ev: any, idx: number) => (
                  <div
                    key={idx}
                    className="flex items-start justify-between gap-2 rounded border border-slate-100 dark:border-zinc-800 px-3 py-2"
                  >
                    <div>
                      <p className="font-semibold">{ev.status}</p>
                      <p className="text-slate-500 text-[11px]">{ev.message}</p>
                    </div>
                    <span className="text-[10.5px] text-slate-400 whitespace-nowrap">
                      {formatDate(ev.timestamp)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </AdminModal>

      {/* Steadfast Return Request Modal */}
      <AdminModal
        open={Boolean(returnModalShipment)}
        onClose={() => setReturnModalShipment(null)}
        title="Create Steadfast Return Request"
        subtitle={`Order #${returnModalShipment?.orderNumber || ""} • CID: ${
          returnModalShipment?.consignmentId || ""
        }`}
        footer={
          <>
            <AdminButton variant="secondary" onClick={() => setReturnModalShipment(null)}>
              Cancel
            </AdminButton>
            <AdminButton
              onClick={async () => {
                if (!returnModalShipment) return;
                try {
                  const res = await fetch("/api/courier/returns", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      shipmentId: returnModalShipment._id,
                      reason: returnReason,
                    }),
                  });
                  const data = await res.json();
                  if (!res.ok) throw new Error(data.error || "Return request failed");
                  toast.success("Steadfast return request submitted");
                  setReturnModalShipment(null);
                  loadShipments();
                } catch (err: any) {
                  toast.error(err.message || "Failed to submit return request");
                }
              }}
            >
              Submit Return Request
            </AdminButton>
          </>
        }
      >
        <AdminField label="Return Reason">
          <textarea
            rows={3}
            value={returnReason}
            onChange={(e) => setReturnReason(e.target.value)}
            placeholder="Reason for returning parcel..."
            className="w-full rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 p-3 text-xs"
          />
        </AdminField>
      </AdminModal>
    </div>
  );
}
