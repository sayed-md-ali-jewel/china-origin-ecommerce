"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Truck, RefreshCw, Settings, Loader2, CheckCircle2, Phone, MapPin } from "lucide-react";
import { toast } from "sonner";
import { formatCurrency, formatDate } from "@/lib/utils";
import { AdminBadge } from "./ui/AdminUI";

function SteadfastLogo({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M4 7.5L13.5 3L20 6.5L10.5 11L4 7.5Z"
        fill="currentColor"
      />
      <path
        d="M4 12.5L13.5 8L20 11.5L10.5 16L4 12.5Z"
        fill="currentColor"
        fillOpacity="0.82"
      />
      <path
        d="M6 17.5L13.5 14L18 16.5L10.5 20L6 17.5Z"
        fill="currentColor"
        fillOpacity="0.65"
      />
    </svg>
  );
}

function PathaoLogo({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M6 4H13.5C16.8137 4 19 6.01472 19 8.8C19 11.5853 16.8137 13.6 13.5 13.6H9.8V20H6V4ZM9.8 10.6H13.2C14.7 10.6 15.6 9.85 15.6 8.8C15.6 7.75 14.7 7 13.2 7H9.8V10.6Z"
        fill="currentColor"
      />
    </svg>
  );
}

interface AdminCourierClientProps {
  initialOrders: any[];
}

export default function AdminCourierClient({ initialOrders }: AdminCourierClientProps) {
  const [activeTab, setActiveTab] = useState<"dispatch" | "settings">("dispatch");
  const [orders, setOrders] = useState<any[]>(initialOrders);
  const [dispatchingId, setDispatchingId] = useState<string | null>(null);
  const [refreshingId, setRefreshingId] = useState<string | null>(null);
  const [savingConfig, setSavingConfig] = useState(false);

  // Steadfast Config State
  const [sfEnabled, setSfEnabled] = useState(false);
  const [sfApiKey, setSfApiKey] = useState("");
  const [sfSecretKey, setSfSecretKey] = useState("");
  const [sfBaseUrl, setSfBaseUrl] = useState("https://portal.packzy.com/api/v1");
  const [sfHasSecret, setSfHasSecret] = useState(false);

  // Pathao Config State
  const [ptEnabled, setPtEnabled] = useState(false);
  const [ptSandbox, setPtSandbox] = useState(true);
  const [ptClientId, setPtClientId] = useState("");
  const [ptClientSecret, setPtClientSecret] = useState("");
  const [ptUsername, setPtUsername] = useState("");
  const [ptPassword, setPtPassword] = useState("");
  const [ptStoreId, setPtStoreId] = useState("");
  const [ptHasSecret, setPtHasSecret] = useState(false);

  useEffect(() => {
    fetch("/api/admin/courier/config")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return;
        if (data.steadfast) {
          setSfEnabled(data.steadfast.enabled);
          setSfApiKey(data.steadfast.apiKey || "");
          setSfBaseUrl(data.steadfast.baseUrl || "https://portal.packzy.com/api/v1");
          setSfHasSecret(data.steadfast.hasSecret);
        }
        if (data.pathao) {
          setPtEnabled(data.pathao.enabled);
          setPtSandbox(data.pathao.sandbox);
          setPtClientId(data.pathao.clientId || "");
          setPtUsername(data.pathao.username || "");
          setPtStoreId(data.pathao.storeId || "");
          setPtHasSecret(data.pathao.hasSecret);
        }
      })
      .catch(() => {});
  }, []);

  const handleDispatch = async (orderId: string, provider: "steadfast" | "pathao") => {
    setDispatchingId(`${orderId}-${provider}`);
    try {
      const res = await fetch("/api/admin/courier/dispatch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, provider }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Dispatch failed");
      setOrders((prev) => prev.map((o) => (o._id === orderId ? data.order : o)));
      toast.success(
        `Dispatched to ${provider.toUpperCase()}! Consignment: ${data.consignmentId}`
      );
    } catch (err: any) {
      toast.error(err.message || "Failed to dispatch parcel");
    } finally {
      setDispatchingId(null);
    }
  };

  const handleRefreshStatus = async (orderId: string) => {
    setRefreshingId(orderId);
    try {
      const res = await fetch(`/api/admin/courier/dispatch?orderId=${orderId}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to refresh status");
      setOrders((prev) => prev.map((o) => (o._id === orderId ? data.order : o)));
      toast.success(`Live Courier Status: ${data.status}`);
    } catch (err: any) {
      toast.error(err.message || "Status refresh failed");
    } finally {
      setRefreshingId(null);
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    try {
      const res = await fetch("/api/admin/courier/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          steadfast: {
            enabled: sfEnabled,
            apiKey: sfApiKey,
            ...(sfSecretKey ? { secretKey: sfSecretKey } : {}),
            baseUrl: sfBaseUrl,
          },
          pathao: {
            enabled: ptEnabled,
            sandbox: ptSandbox,
            clientId: ptClientId,
            ...(ptClientSecret ? { clientSecret: ptClientSecret } : {}),
            username: ptUsername,
            ...(ptPassword ? { password: ptPassword } : {}),
            storeId: ptStoreId,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save credentials");
      toast.success("Courier API credentials saved");
      setSfSecretKey("");
      setPtClientSecret("");
      setPtPassword("");
    } catch (err: any) {
      toast.error(err.message || "Save failed");
    } finally {
      setSavingConfig(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1.5 bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[10px] p-1.5">
        <button
          type="button"
          onClick={() => setActiveTab("dispatch")}
          className={`inline-flex items-center justify-center gap-2 px-4 py-2 !rounded-[5px] text-xs font-semibold whitespace-nowrap transition-colors ${
            activeTab === "dispatch"
              ? "bg-indigo-600 text-white"
              : "text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800"
          }`}
        >
          <Truck className="w-3.5 h-3.5 shrink-0" />
          <span>Parcel Dispatch &amp; Tracking</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("settings")}
          className={`inline-flex items-center justify-center gap-2 px-4 py-2 !rounded-[5px] text-xs font-semibold whitespace-nowrap transition-colors ${
            activeTab === "settings"
              ? "bg-indigo-600 text-white"
              : "text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800"
          }`}
        >
          <Settings className="w-3.5 h-3.5 shrink-0" />
          <span>Steadfast &amp; Pathao API Keys</span>
        </button>
      </div>

      {activeTab === "dispatch" ? (
        <div className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[10px] overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="bg-slate-50/80 dark:bg-zinc-950/60 border-b border-slate-200 dark:border-zinc-800 text-slate-500 uppercase font-bold tracking-wider text-[10.5px]">
                <th className="py-3 px-4">Order</th>
                <th className="py-3 px-4">Recipient &amp; Address</th>
                <th className="py-3 px-4 text-center">COD / Total</th>
                <th className="py-3 px-4 text-center">Courier &amp; Consignment</th>
                <th className="py-3 px-4 text-center">Live Status</th>
                <th className="py-3 px-4 text-right">Dispatch / Track</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
              {orders.map((o) => {
                const cod =
                  o.paymentStatus === "paid"
                    ? 0
                    : o.dueBalance > 0
                    ? o.dueBalance
                    : o.totalPrice;
                const addressText = [o.shippingAddress?.street, o.shippingAddress?.city]
                  .filter(Boolean)
                  .join(", ");

                return (
                  <tr
                    key={o._id}
                    className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/40 transition-colors"
                  >
                    <td className="py-3.5 px-4 align-top">
                      <Link
                        href={`/admin/orders/${o._id}`}
                        className="font-mono font-bold text-[12.5px] text-indigo-600 dark:text-indigo-400 hover:underline block"
                      >
                        #{o.orderNumber}
                      </Link>
                      <span className="text-[11px] text-slate-400 block mt-0.5">
                        {formatDate(o.createdAt)}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 align-top">
                      <p className="font-semibold text-[12.5px] text-slate-900 dark:text-zinc-100">
                        {o.customerName || "Guest Customer"}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-1 text-[11px] text-slate-500 dark:text-zinc-400">
                        {o.customerPhone && (
                          <span className="inline-flex items-center gap-1">
                            <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                            {o.customerPhone}
                          </span>
                        )}
                        {addressText && (
                          <span className="inline-flex items-center gap-1 truncate max-w-xs">
                            <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="truncate">{addressText}</span>
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 align-top text-center">
                      <p className="font-bold text-[13px] text-slate-900 dark:text-zinc-100 tabular-nums">
                        {formatCurrency(o.totalPrice)}
                      </p>
                      <p className="text-[10.5px] font-medium text-amber-600 mt-0.5 tabular-nums">
                        COD: {formatCurrency(cod)}
                      </p>
                    </td>

                    <td className="py-3.5 px-4 align-top text-center">
                      {o.courierProvider ? (
                        <div className="inline-flex flex-col items-center">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold uppercase ${
                              o.courierProvider === "steadfast"
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : "bg-rose-50 text-rose-700 border border-rose-200"
                            }`}
                          >
                            {o.courierProvider === "steadfast" ? (
                              <SteadfastLogo className="w-3.5 h-3.5" />
                            ) : (
                              <PathaoLogo className="w-3.5 h-3.5" />
                            )}
                            {o.courierProvider}
                          </span>
                          <span className="text-[10.5px] font-mono text-slate-500 mt-1">
                            CID: {o.courierConsignmentId}
                          </span>
                        </div>
                      ) : (
                        <span className="text-[11.5px] text-slate-400">Not Dispatched</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 align-top text-center">
                      {o.courierStatus ? (
                        <AdminBadge variant="success" dot>
                          {String(o.courierStatus).toUpperCase()}
                        </AdminBadge>
                      ) : (
                        <span className="text-slate-400 text-[12px]">—</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 align-top text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        {o.courierConsignmentId ? (
                          <button
                            type="button"
                            onClick={() => handleRefreshStatus(o._id)}
                            disabled={refreshingId === o._id}
                            title="Refresh Live Courier Status"
                            aria-label="Refresh Live Courier Status"
                            className="w-8 h-8 inline-flex items-center justify-center !rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-600 dark:text-zinc-300 transition-colors"
                          >
                            <RefreshCw
                              className={`w-3.5 h-3.5 ${refreshingId === o._id ? "animate-spin" : ""}`}
                            />
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => handleDispatch(o._id, "steadfast")}
                              disabled={dispatchingId === `${o._id}-steadfast`}
                              title="Dispatch via Steadfast Courier"
                              aria-label="Dispatch via Steadfast Courier"
                              className="w-8 h-8 inline-flex items-center justify-center !rounded-[5px] border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 transition-colors disabled:opacity-50"
                            >
                              {dispatchingId === `${o._id}-steadfast` ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <SteadfastLogo className="w-4 h-4" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDispatch(o._id, "pathao")}
                              disabled={dispatchingId === `${o._id}-pathao`}
                              title="Dispatch via Pathao Courier"
                              aria-label="Dispatch via Pathao Courier"
                              className="w-8 h-8 inline-flex items-center justify-center !rounded-[5px] border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 transition-colors disabled:opacity-50"
                            >
                              {dispatchingId === `${o._id}-pathao` ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <PathaoLogo className="w-4 h-4" />
                              )}
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <form onSubmit={handleSaveConfig} className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Steadfast Card */}
          <div className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[10px] p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-[5px] bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center">
                  <SteadfastLogo className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-[13px] font-bold text-slate-900 dark:text-zinc-50">
                    Steadfast Courier API
                  </h3>
                  <p className="text-[11.5px] text-slate-500">portal.packzy.com API integration</p>
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={sfEnabled}
                  onChange={(e) => setSfEnabled(e.target.checked)}
                  className="w-4 h-4 accent-emerald-600"
                />
                <span>Enabled</span>
              </label>
            </div>

            <div className="space-y-3.5">
              <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                  Api-Key
                </label>
                <input
                  type="text"
                  value={sfApiKey}
                  onChange={(e) => setSfApiKey(e.target.value)}
                  placeholder="Enter Steadfast Api-Key"
                  className="w-full h-11 px-3 !bg-transparent text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none !border-0 !ring-0"
                />
              </div>
              <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                  Secret-Key {sfHasSecret && <span className="text-emerald-600">(Saved)</span>}
                </label>
                <input
                  type="password"
                  value={sfSecretKey}
                  onChange={(e) => setSfSecretKey(e.target.value)}
                  placeholder={sfHasSecret ? "Leave blank to keep existing secret" : "Enter Secret-Key"}
                  className="w-full h-11 px-3 !bg-transparent text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none !border-0 !ring-0"
                />
              </div>
              <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                  Base URL
                </label>
                <input
                  type="text"
                  value={sfBaseUrl}
                  onChange={(e) => setSfBaseUrl(e.target.value)}
                  className="w-full h-11 px-3 !bg-transparent text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none !border-0 !ring-0"
                />
              </div>
            </div>
          </div>

          {/* Pathao Card */}
          <div className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[10px] p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-[5px] bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center">
                  <PathaoLogo className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-[13px] font-bold text-slate-900 dark:text-zinc-50">
                    Pathao Courier API
                  </h3>
                  <p className="text-[11.5px] text-slate-500">Hermes / Aladdin OAuth2 integration</p>
                </div>
              </div>
              <div className="flex items-center gap-3 text-xs font-semibold">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ptSandbox}
                    onChange={(e) => setPtSandbox(e.target.checked)}
                    className="w-4 h-4 accent-amber-600"
                  />
                  <span>Sandbox</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ptEnabled}
                    onChange={(e) => setPtEnabled(e.target.checked)}
                    className="w-4 h-4 accent-rose-600"
                  />
                  <span>Enabled</span>
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                  Client ID
                </label>
                <input
                  type="text"
                  value={ptClientId}
                  onChange={(e) => setPtClientId(e.target.value)}
                  placeholder="Pathao Client ID"
                  className="w-full h-11 px-3 !bg-transparent text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none !border-0 !ring-0"
                />
              </div>
              <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                  Client Secret {ptHasSecret && <span className="text-emerald-600">(Saved)</span>}
                </label>
                <input
                  type="password"
                  value={ptClientSecret}
                  onChange={(e) => setPtClientSecret(e.target.value)}
                  placeholder={ptHasSecret ? "Leave blank to keep existing" : "Client Secret"}
                  className="w-full h-11 px-3 !bg-transparent text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none !border-0 !ring-0"
                />
              </div>
              <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                  Merchant Username (Email)
                </label>
                <input
                  type="text"
                  value={ptUsername}
                  onChange={(e) => setPtUsername(e.target.value)}
                  placeholder="merchant@example.com"
                  className="w-full h-11 px-3 !bg-transparent text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none !border-0 !ring-0"
                />
              </div>
              <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                  Merchant Password
                </label>
                <input
                  type="password"
                  value={ptPassword}
                  onChange={(e) => setPtPassword(e.target.value)}
                  placeholder="Leave blank to keep existing"
                  className="w-full h-11 px-3 !bg-transparent text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none !border-0 !ring-0"
                />
              </div>
              <div className="sm:col-span-2 relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                  Pathao Store ID
                </label>
                <input
                  type="text"
                  value={ptStoreId}
                  onChange={(e) => setPtStoreId(e.target.value)}
                  placeholder="e.g. 12345"
                  className="w-full h-11 px-3 !bg-transparent text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none !border-0 !ring-0"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={savingConfig}
              className="inline-flex items-center gap-2 h-10 px-6 !rounded-[5px] bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors disabled:opacity-50"
            >
              {savingConfig ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              <span>Save Courier API Settings</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
