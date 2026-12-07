"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  Eye,
  Save,
  ShieldCheck,
  RefreshCw,
  Wallet,
  CreditCard,
  Settings,
  Building,
  Smartphone,
} from "lucide-react";
import {
  DEFAULT_MANUAL_PAYMENT_ACCOUNTS,
  IManualPaymentAccounts,
} from "@/lib/paymentAccounts";
import { formatBDT } from "@/components/products/pdp/formatBDT";
import { ModernSelect } from "@/components/ui/ModernSelect";
import { ModernDatePicker } from "@/components/ui/ModernDatePicker";
import { toast } from "sonner";
import { AdminBadge, AdminModal, AdminStatCard } from "./ui/AdminUI";

interface TransactionRow {
  _id: string;
  orderId: string;
  orderNumber: string;
  tranId: string;
  valId?: string;
  bankTranId?: string;
  environment: "sandbox" | "live";
  cardType?: string;
  cardIssuer?: string;
  amount: number;
  currency: string;
  status: "pending" | "paid" | "failed" | "cancelled" | "refunded";
  customerName: string;
  customerEmail: string;
  validationStatus?: string;
  validationData?: Record<string, unknown>;
  errorMessage?: string;
  createdAt: string;
}

interface GatewayConfigState {
  enabled: boolean;
  environment: "sandbox" | "live";
  sandboxStoreId: string;
  sandboxStorePassword: string;
  hasSandboxPassword: boolean;
  liveStoreId: string;
  liveStorePassword: string;
  hasLivePassword: boolean;
  sandboxApiBaseUrl: string;
  liveApiBaseUrl: string;
  successUrl: string;
  failUrl: string;
  cancelUrl: string;
  ipnUrl: string;
}

export default function AdminPaymentsClient() {
  const [tab, setTab] = useState<"transactions" | "accounts" | "settings">("transactions");
  const [transactions, setTransactions] = useState<TransactionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [manualAccounts, setManualAccounts] = useState<IManualPaymentAccounts>(
    DEFAULT_MANUAL_PAYMENT_ACCOUNTS
  );
  const [savingAccounts, setSavingAccounts] = useState(false);

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [inspectTx, setInspectTx] = useState<TransactionRow | null>(null);

  const [config, setConfig] = useState<GatewayConfigState>({
    enabled: true,
    environment: "sandbox",
    sandboxStoreId: "",
    sandboxStorePassword: "",
    hasSandboxPassword: false,
    liveStoreId: "",
    liveStorePassword: "",
    hasLivePassword: false,
    sandboxApiBaseUrl: "https://sandbox.sslcommerz.com",
    liveApiBaseUrl: "https://securepay.sslcommerz.com",
    successUrl: "",
    failUrl: "",
    cancelUrl: "",
    ipnUrl: "",
  });
  const [savingConfig, setSavingConfig] = useState(false);

  const fetchPayments = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (fromDate) params.set("from", fromDate);
      if (toDate) params.set("to", toDate);

      const res = await fetch(`/api/admin/payments?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setTransactions(data.transactions || []);
        if (data.config) {
          setConfig((prev) => ({
            ...prev,
            ...data.config,
            sandboxStorePassword: "",
            liveStorePassword: "",
          }));
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, fromDate, toDate]);

  useEffect(() => {
    fetch("/api/payments/accounts")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setManualAccounts(data);
      })
      .catch(() => {});
  }, []);

  const handleSaveAccounts = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAccounts(true);
    try {
      const res = await fetch("/api/payments/accounts", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(manualAccounts),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save accounts");
      setManualAccounts(data);
      toast.success("Manual payment accounts saved");
    } catch (err: any) {
      toast.error(err.message || "Error saving manual payment accounts");
    } finally {
      setSavingAccounts(false);
    }
  };

  const stats = useMemo(() => {
    const paidTotal = transactions
      .filter((t) => t.status === "paid")
      .reduce((s, t) => s + (t.amount || 0), 0);
    const pendingCount = transactions.filter((t) => t.status === "pending").length;
    const failedCount = transactions.filter(
      (t) => t.status === "failed" || t.status === "cancelled"
    ).length;
    return { paidTotal, pendingCount, failedCount, totalCount: transactions.length };
  }, [transactions]);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    try {
      const res = await fetch("/api/admin/payments", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      if (!res.ok) throw new Error("Failed to save settings");
      toast.success("SSLCommerz gateway settings saved");
      fetchPayments();
    } catch (err: any) {
      toast.error(err.message || "Error saving settings");
    } finally {
      setSavingConfig(false);
    }
  };

  const statusBadgeVariant = (
    st: TransactionRow["status"]
  ): "success" | "warning" | "danger" | "neutral" => {
    if (st === "paid") return "success";
    if (st === "pending") return "warning";
    if (st === "failed") return "danger";
    return "neutral";
  };

  return (
    <div className="space-y-5">
      {/* Tab Switcher */}
      <div className="inline-flex flex-wrap items-center gap-1.5 bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[10px] p-1.5">
        <button
          type="button"
          onClick={() => setTab("transactions")}
          className={`inline-flex items-center gap-2 px-4 py-2 !rounded-[5px] text-xs font-semibold whitespace-nowrap transition-colors ${
            tab === "transactions"
              ? "bg-indigo-600 text-white"
              : "text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800"
          }`}
        >
          <CreditCard className="w-3.5 h-3.5 shrink-0" />
          <span>Transactions ({transactions.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("accounts")}
          className={`inline-flex items-center gap-2 px-4 py-2 !rounded-[5px] text-xs font-semibold whitespace-nowrap transition-colors ${
            tab === "accounts"
              ? "bg-indigo-600 text-white"
              : "text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800"
          }`}
        >
          <Building className="w-3.5 h-3.5 shrink-0" />
          <span>Manual Accounts (bKash / Nagad / Bank)</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("settings")}
          className={`inline-flex items-center gap-2 px-4 py-2 !rounded-[5px] text-xs font-semibold whitespace-nowrap transition-colors ${
            tab === "settings"
              ? "bg-indigo-600 text-white"
              : "text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800"
          }`}
        >
          <Settings className="w-3.5 h-3.5 shrink-0" />
          <span>Gateway Settings</span>
        </button>
      </div>

      {tab === "transactions" ? (
        <div className="space-y-5">
          {/* Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <AdminStatCard
              label="Collected Volume"
              value={formatBDT(stats.paidTotal)}
              subtext="Verified paid transactions"
              icon={<Wallet className="w-4 h-4" />}
              tone="emerald"
            />
            <AdminStatCard
              label="Total Transactions"
              value={stats.totalCount}
              subtext="All SSLCommerz attempts"
              icon={<CreditCard className="w-4 h-4" />}
              tone="indigo"
            />
            <AdminStatCard
              label="Pending"
              value={stats.pendingCount}
              subtext="Awaiting gateway callback"
              icon={<Clock className="w-4 h-4" />}
              tone="amber"
            />
            <AdminStatCard
              label="Failed / Cancelled"
              value={stats.failedCount}
              subtext="Declined or aborted"
              icon={<XCircle className="w-4 h-4" />}
              tone="rose"
            />
          </div>

          {/* Search & Filters */}
          <div className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[10px] p-3.5 flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && fetchPayments()}
                placeholder="Search Order #, Tran ID, or Customer..."
                className="h-9 w-full !rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 pl-9 pr-3 text-xs text-slate-800 dark:text-zinc-100 focus:outline-none focus:border-blue-600"
              />
            </div>

            <div className="w-full sm:w-40 shrink-0">
              <ModernSelect
                value={statusFilter}
                onChange={setStatusFilter}
                ariaLabel="Filter by payment status"
                triggerClassName="h-9 !rounded-[5px]"
                options={[
                  { value: "all", label: "All Statuses" },
                  { value: "paid", label: "Paid" },
                  { value: "pending", label: "Pending" },
                  { value: "failed", label: "Failed" },
                  { value: "cancelled", label: "Cancelled" },
                  { value: "refunded", label: "Refunded" },
                ]}
              />
            </div>

            <ModernDatePicker
              value={fromDate}
              onChange={setFromDate}
              presetMode="past"
              placeholder="From date"
              triggerClassName="h-9 !rounded-[5px]"
            />
            <ModernDatePicker
              value={toDate}
              onChange={setToDate}
              presetMode="past"
              placeholder="To date"
              align="right"
              triggerClassName="h-9 !rounded-[5px]"
            />

            <button
              type="button"
              onClick={fetchPayments}
              className="inline-flex h-9 items-center gap-1.5 !rounded-[5px] bg-indigo-600 hover:bg-indigo-700 px-4 text-xs font-semibold text-white transition-colors"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Search
            </button>
          </div>

          {/* Table */}
          <div className="overflow-x-auto rounded-[10px] border border-[#E8EAEF] bg-white dark:border-zinc-800 dark:bg-zinc-900">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:border-zinc-800 dark:bg-zinc-950/60">
                  <th className="px-4 py-3">Transaction ID</th>
                  <th className="px-4 py-3">Order #</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3 text-center">Channel</th>
                  <th className="px-4 py-3 text-center">Amount</th>
                  <th className="px-4 py-3 text-center">Status</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-slate-400">
                      Loading transactions...
                    </td>
                  </tr>
                ) : transactions.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-slate-400">
                      No payment transactions found.
                    </td>
                  </tr>
                ) : (
                  transactions.map((tx) => (
                    <tr
                      key={tx._id}
                      className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/40 transition-colors"
                    >
                      <td className="px-4 py-3.5 font-mono font-semibold text-[12px] text-slate-900 dark:text-zinc-100">
                        {tx.tranId}
                      </td>
                      <td className="px-4 py-3.5 font-mono font-bold text-[12.5px]">
                        {tx.orderId ? (
                          <Link
                            href={`/admin/orders/${tx.orderId}`}
                            className="text-indigo-600 dark:text-indigo-400 hover:underline"
                          >
                            #{tx.orderNumber}
                          </Link>
                        ) : (
                          <span className="text-indigo-600 dark:text-indigo-400">
                            #{tx.orderNumber}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-[12.5px] text-slate-900 dark:text-zinc-100">
                          {tx.customerName}
                        </p>
                        <p className="text-[11px] text-slate-400">{tx.customerEmail}</p>
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <div className="inline-flex items-center gap-1.5">
                          <span className="font-medium text-slate-700 dark:text-zinc-200 capitalize">
                            {tx.cardType || "SSLCommerz"}
                          </span>
                          <span className="rounded-[5px] border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                            {tx.environment}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-center font-bold text-[13px] text-slate-900 dark:text-zinc-100 tabular-nums">
                        {formatBDT(tx.amount)}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <AdminBadge variant={statusBadgeVariant(tx.status)} dot>
                          {tx.status.toUpperCase()}
                        </AdminBadge>
                      </td>
                      <td className="px-4 py-3.5 text-[11.5px] text-slate-500 whitespace-nowrap tabular-nums">
                        {new Date(tx.createdAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setInspectTx(tx)}
                          className="inline-flex h-8 items-center gap-1.5 !rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 text-[11.5px] font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors"
                        >
                          <Eye className="h-3.5 w-3.5 text-slate-500" />
                          Inspect
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : tab === "accounts" ? (
        <form onSubmit={handleSaveAccounts} className="space-y-5 max-w-4xl">
          {/* Mobile Wallets */}
          <div className="rounded-[10px] border border-[#E8EAEF] bg-white p-5 space-y-4 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-zinc-800">
              <Smartphone className="h-4 w-4 text-indigo-600" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                bKash &amp; Nagad Merchant / Personal Numbers
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                  bKash Number
                </label>
                <input
                  type="text"
                  value={manualAccounts.bkashNumber}
                  onChange={(e) =>
                    setManualAccounts((p) => ({ ...p, bkashNumber: e.target.value }))
                  }
                  placeholder="01700-000000"
                  className="h-11 w-full px-3 !bg-transparent text-[12.5px] text-slate-800 dark:text-zinc-100 focus:!outline-none !border-0 !ring-0"
                />
              </div>

              <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                  bKash Account Type (e.g. Merchant / Personal)
                </label>
                <input
                  type="text"
                  value={manualAccounts.bkashAccountType}
                  onChange={(e) =>
                    setManualAccounts((p) => ({ ...p, bkashAccountType: e.target.value }))
                  }
                  placeholder="Merchant"
                  className="h-11 w-full px-3 !bg-transparent text-[12.5px] text-slate-800 dark:text-zinc-100 focus:!outline-none !border-0 !ring-0"
                />
              </div>

              <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                  Nagad Number
                </label>
                <input
                  type="text"
                  value={manualAccounts.nagadNumber}
                  onChange={(e) =>
                    setManualAccounts((p) => ({ ...p, nagadNumber: e.target.value }))
                  }
                  placeholder="01700-000000"
                  className="h-11 w-full px-3 !bg-transparent text-[12.5px] text-slate-800 dark:text-zinc-100 focus:!outline-none !border-0 !ring-0"
                />
              </div>

              <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                  Nagad Account Type (e.g. Merchant / Personal)
                </label>
                <input
                  type="text"
                  value={manualAccounts.nagadAccountType}
                  onChange={(e) =>
                    setManualAccounts((p) => ({ ...p, nagadAccountType: e.target.value }))
                  }
                  placeholder="Merchant"
                  className="h-11 w-full px-3 !bg-transparent text-[12.5px] text-slate-800 dark:text-zinc-100 focus:!outline-none !border-0 !ring-0"
                />
              </div>
            </div>
          </div>

          {/* Corporate Bank Wire Details */}
          <div className="rounded-[10px] border border-[#E8EAEF] bg-white p-5 space-y-4 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-zinc-800">
              <Building className="h-4 w-4 text-indigo-600" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Direct Corporate Bank Wire Details
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                  Bank Name
                </label>
                <input
                  type="text"
                  value={manualAccounts.bankName}
                  onChange={(e) =>
                    setManualAccounts((p) => ({ ...p, bankName: e.target.value }))
                  }
                  placeholder="Eastern Bank PLC"
                  className="h-11 w-full px-3 !bg-transparent text-[12.5px] text-slate-800 dark:text-zinc-100 focus:!outline-none !border-0 !ring-0"
                />
              </div>

              <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                  Account Holder / Company Name
                </label>
                <input
                  type="text"
                  value={manualAccounts.bankAccountName}
                  onChange={(e) =>
                    setManualAccounts((p) => ({ ...p, bankAccountName: e.target.value }))
                  }
                  placeholder="Aura Apparel Ltd."
                  className="h-11 w-full px-3 !bg-transparent text-[12.5px] text-slate-800 dark:text-zinc-100 focus:!outline-none !border-0 !ring-0"
                />
              </div>

              <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                  Account Number
                </label>
                <input
                  type="text"
                  value={manualAccounts.bankAccountNumber}
                  onChange={(e) =>
                    setManualAccounts((p) => ({ ...p, bankAccountNumber: e.target.value }))
                  }
                  placeholder="112-0049-8832-01"
                  className="h-11 w-full px-3 !bg-transparent text-[12.5px] font-mono text-slate-800 dark:text-zinc-100 focus:!outline-none !border-0 !ring-0"
                />
              </div>

              <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                  Branch Name
                </label>
                <input
                  type="text"
                  value={manualAccounts.bankBranch}
                  onChange={(e) =>
                    setManualAccounts((p) => ({ ...p, bankBranch: e.target.value }))
                  }
                  placeholder="Gulshan Branch"
                  className="h-11 w-full px-3 !bg-transparent text-[12.5px] text-slate-800 dark:text-zinc-100 focus:!outline-none !border-0 !ring-0"
                />
              </div>

              <div className="relative sm:col-span-2 rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                  Routing Number (Optional)
                </label>
                <input
                  type="text"
                  value={manualAccounts.bankRoutingNumber}
                  onChange={(e) =>
                    setManualAccounts((p) => ({ ...p, bankRoutingNumber: e.target.value }))
                  }
                  placeholder="e.g. 095261720"
                  className="h-11 w-full px-3 !bg-transparent text-[12.5px] font-mono text-slate-800 dark:text-zinc-100 focus:!outline-none !border-0 !ring-0"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingAccounts}
              className="inline-flex h-10 items-center gap-2 !rounded-[5px] bg-indigo-600 px-6 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {savingAccounts ? "Saving..." : "Save Payment Accounts"}
            </button>
          </div>
        </form>
      ) : (
        /* Gateway Settings Form - Full Width 2-Column Layout */
        <form onSubmit={handleSaveConfig} className="space-y-5">
          {/* Header & Environment Bar */}
          <div className="rounded-[10px] border border-[#E8EAEF] bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[8px] bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  SSLCommerz Gateway Configuration
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Credentials are stored server-side and never exposed to the storefront.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-500">Environment:</span>
                <div className="inline-flex rounded-[5px] border border-slate-200 bg-slate-50 p-1 dark:border-zinc-700 dark:bg-zinc-950">
                  {(["sandbox", "live"] as const).map((env) => (
                    <button
                      key={env}
                      type="button"
                      onClick={() => setConfig((p) => ({ ...p, environment: env }))}
                      className={`h-7 px-3.5 !rounded-[4px] text-xs font-semibold capitalize transition-colors ${
                        config.environment === env
                          ? env === "live"
                            ? "bg-emerald-600 text-white"
                            : "bg-indigo-600 text-white"
                          : "text-slate-600 dark:text-zinc-400 hover:text-slate-900"
                      }`}
                    >
                      {env}
                    </button>
                  ))}
                </div>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700 dark:text-zinc-200">
                <input
                  type="checkbox"
                  checked={config.enabled}
                  onChange={(e) =>
                    setConfig((p) => ({ ...p, enabled: e.target.checked }))
                  }
                  className="h-4 w-4 accent-indigo-600"
                />
                <span>Enable SSLCommerz</span>
              </label>
            </div>
          </div>

          {/* 2-Column Credentials Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Sandbox Credentials */}
            <div className="rounded-[10px] border border-[#E8EAEF] bg-white p-5 space-y-4 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
                <div>
                  <h3 className="text-[13px] font-bold text-slate-900 dark:text-zinc-100">
                    Sandbox Credentials
                  </h3>
                  <p className="text-[11.5px] text-slate-500">
                    Test environment for development &amp; QA
                  </p>
                </div>
                <AdminBadge variant={config.environment === "sandbox" ? "indigo" : "neutral"}>
                  {config.environment === "sandbox" ? "ACTIVE" : "STANDBY"}
                </AdminBadge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                  <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                    Sandbox Store ID
                  </label>
                  <input
                    type="text"
                    value={config.sandboxStoreId}
                    onChange={(e) =>
                      setConfig((p) => ({ ...p, sandboxStoreId: e.target.value }))
                    }
                    placeholder="e.g. aura66..."
                    className="h-11 w-full px-3 !bg-transparent text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none !border-0 !ring-0"
                  />
                </div>

                <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                  <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                    Sandbox Password{" "}
                    {config.hasSandboxPassword && (
                      <span className="text-emerald-600">(Saved)</span>
                    )}
                  </label>
                  <input
                    type="password"
                    value={config.sandboxStorePassword}
                    onChange={(e) =>
                      setConfig((p) => ({ ...p, sandboxStorePassword: e.target.value }))
                    }
                    placeholder="Leave blank to keep existing"
                    className="h-11 w-full px-3 !bg-transparent text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none !border-0 !ring-0"
                  />
                </div>

                <div className="sm:col-span-2 relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                  <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                    Sandbox API Base URL
                  </label>
                  <input
                    type="url"
                    value={config.sandboxApiBaseUrl}
                    onChange={(e) =>
                      setConfig((p) => ({ ...p, sandboxApiBaseUrl: e.target.value }))
                    }
                    className="h-11 w-full px-3 !bg-transparent text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none !border-0 !ring-0"
                  />
                </div>
              </div>
            </div>

            {/* Live Production Credentials */}
            <div className="rounded-[10px] border border-[#E8EAEF] bg-white p-5 space-y-4 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
                <div>
                  <h3 className="text-[13px] font-bold text-slate-900 dark:text-zinc-100">
                    Live Production Credentials
                  </h3>
                  <p className="text-[11.5px] text-slate-500">
                    Real-money merchant gateway credentials
                  </p>
                </div>
                <AdminBadge variant={config.environment === "live" ? "success" : "neutral"}>
                  {config.environment === "live" ? "ACTIVE" : "STANDBY"}
                </AdminBadge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                  <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                    Live Store ID
                  </label>
                  <input
                    type="text"
                    value={config.liveStoreId}
                    onChange={(e) =>
                      setConfig((p) => ({ ...p, liveStoreId: e.target.value }))
                    }
                    placeholder="Merchant Store ID"
                    className="h-11 w-full px-3 !bg-transparent text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none !border-0 !ring-0"
                  />
                </div>

                <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                  <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                    Live Password{" "}
                    {config.hasLivePassword && (
                      <span className="text-emerald-600">(Saved)</span>
                    )}
                  </label>
                  <input
                    type="password"
                    value={config.liveStorePassword}
                    onChange={(e) =>
                      setConfig((p) => ({ ...p, liveStorePassword: e.target.value }))
                    }
                    placeholder="Leave blank to keep existing"
                    className="h-11 w-full px-3 !bg-transparent text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none !border-0 !ring-0"
                  />
                </div>

                <div className="sm:col-span-2 relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                  <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                    Live API Base URL
                  </label>
                  <input
                    type="url"
                    value={config.liveApiBaseUrl}
                    onChange={(e) =>
                      setConfig((p) => ({ ...p, liveApiBaseUrl: e.target.value }))
                    }
                    className="h-11 w-full px-3 !bg-transparent text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none !border-0 !ring-0"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Callback URL Overrides */}
          <div className="rounded-[10px] border border-[#E8EAEF] bg-white p-5 space-y-4 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="pb-2.5 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-[13px] font-bold text-slate-900 dark:text-zinc-100">
                Callback URL Overrides
              </h3>
              <p className="text-[11.5px] text-slate-500">
                Optional custom redirect and IPN endpoints
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                  Success URL
                </label>
                <input
                  type="url"
                  value={config.successUrl}
                  onChange={(e) =>
                    setConfig((p) => ({ ...p, successUrl: e.target.value }))
                  }
                  placeholder="/api/payments/sslcommerz/success"
                  className="h-11 w-full px-3 !bg-transparent text-[12.5px] text-slate-800 dark:text-zinc-100 focus:!outline-none !border-0 !ring-0"
                />
              </div>

              <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                  Fail URL
                </label>
                <input
                  type="url"
                  value={config.failUrl}
                  onChange={(e) =>
                    setConfig((p) => ({ ...p, failUrl: e.target.value }))
                  }
                  placeholder="/api/payments/sslcommerz/fail"
                  className="h-11 w-full px-3 !bg-transparent text-[12.5px] text-slate-800 dark:text-zinc-100 focus:!outline-none !border-0 !ring-0"
                />
              </div>

              <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                  Cancel URL
                </label>
                <input
                  type="url"
                  value={config.cancelUrl}
                  onChange={(e) =>
                    setConfig((p) => ({ ...p, cancelUrl: e.target.value }))
                  }
                  placeholder="/api/payments/sslcommerz/cancel"
                  className="h-11 w-full px-3 !bg-transparent text-[12.5px] text-slate-800 dark:text-zinc-100 focus:!outline-none !border-0 !ring-0"
                />
              </div>

              <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                  IPN URL
                </label>
                <input
                  type="url"
                  value={config.ipnUrl}
                  onChange={(e) =>
                    setConfig((p) => ({ ...p, ipnUrl: e.target.value }))
                  }
                  placeholder="/api/payments/sslcommerz/ipn"
                  className="h-11 w-full px-3 !bg-transparent text-[12.5px] text-slate-800 dark:text-zinc-100 focus:!outline-none !border-0 !ring-0"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingConfig}
              className="inline-flex h-10 items-center gap-2 !rounded-[5px] bg-indigo-600 px-6 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {savingConfig ? "Saving..." : "Save Gateway Settings"}
            </button>
          </div>
        </form>
      )}

      {/* Transaction Inspection Modal */}
      <AdminModal
        open={Boolean(inspectTx)}
        onClose={() => setInspectTx(null)}
        title={inspectTx ? `Transaction ${inspectTx.tranId}` : "Transaction Details"}
        subtitle={
          inspectTx
            ? `Order #${inspectTx.orderNumber} • ${new Date(inspectTx.createdAt).toLocaleString()}`
            : undefined
        }
        maxWidth="max-w-xl"
        footer={
          inspectTx && (
            <button
              type="button"
              onClick={() => setInspectTx(null)}
              className="h-9 px-4 !rounded-[5px] bg-indigo-600 hover:bg-indigo-700 text-xs font-semibold text-white transition-colors"
            >
              Close
            </button>
          )
        }
      >
        {inspectTx && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-[10px] border border-[#E8EAEF] dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950/50">
                <span className="text-[11px] text-slate-400 block">Validation ID</span>
                <span className="font-mono font-semibold text-slate-900 dark:text-zinc-100 mt-0.5 block">
                  {inspectTx.valId || "—"}
                </span>
              </div>
              <div className="p-3 rounded-[10px] border border-[#E8EAEF] dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950/50">
                <span className="text-[11px] text-slate-400 block">Bank Tran ID</span>
                <span className="font-mono font-semibold text-slate-900 dark:text-zinc-100 mt-0.5 block">
                  {inspectTx.bankTranId || "—"}
                </span>
              </div>
              <div className="p-3 rounded-[10px] border border-[#E8EAEF] dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950/50">
                <span className="text-[11px] text-slate-400 block">Card / Issuer</span>
                <span className="font-medium text-slate-900 dark:text-zinc-100 mt-0.5 block">
                  {inspectTx.cardType || "—"}{" "}
                  {inspectTx.cardIssuer ? `(${inspectTx.cardIssuer})` : ""}
                </span>
              </div>
              <div className="p-3 rounded-[10px] border border-[#E8EAEF] dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950/50">
                <span className="text-[11px] text-slate-400 block">Validation Status</span>
                <span className="font-semibold text-slate-900 dark:text-zinc-100 mt-0.5 block">
                  {inspectTx.validationStatus || "—"}
                </span>
              </div>
            </div>

            {inspectTx.errorMessage && (
              <div className="rounded-[10px] bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">
                {inspectTx.errorMessage}
              </div>
            )}

            {inspectTx.validationData && (
              <pre className="max-h-48 overflow-auto rounded-[10px] border border-slate-800 bg-zinc-950 p-3 text-[11px] text-zinc-200">
                {JSON.stringify(inspectTx.validationData, null, 2)}
              </pre>
            )}
          </div>
        )}
      </AdminModal>
    </div>
  );
}
