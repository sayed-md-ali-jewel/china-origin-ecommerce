"use client";

import { useState, useEffect, useMemo } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import {
  Download,
  Loader2,
  TrendingUp,
  Wallet,
  CreditCard,
  RotateCcw,
  Search,
  BarChart3,
  Activity,
} from "lucide-react";
import { toast } from "sonner";
import { formatCurrency } from "@/lib/utils";
import { ModernDatePicker } from "@/components/ui/ModernDatePicker";
import { ModernSelect } from "@/components/ui/ModernSelect";
import { exportToExcel, exportToCSV, exportToPDF } from "@/lib/exportUtils";

export default function AdminReportsClient() {
  const [period, setPeriod] = useState<"today" | "daily" | "monthly" | "yearly" | "custom">("today");
  const [channel, setChannel] = useState<"all" | "online" | "offline">("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const [chartType, setChartType] = useState<"bar" | "area">("bar");
  const [loading, setLoading] = useState(true);
  const [report, setReport] = useState<any>({
    summary: {},
    timeSeries: [],
    byProduct: [],
    byCategory: [],
    byPaymentMethod: [],
  });

  const fetchReport = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ period, channel });
      if (period === "custom" && startDate) params.set("startDate", startDate);
      if (period === "custom" && endDate) params.set("endDate", endDate);

      const res = await fetch(`/api/admin/reports?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load report");
      setReport(data);
    } catch (err: any) {
      toast.error(err.message || "Error loading report");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [period, channel]);

  const s = report.summary || {};

  const filteredProducts = useMemo(() => {
    const list = report.byProduct || [];
    const q = productSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (p: any) =>
        (p.title || "").toLowerCase().includes(q) ||
        (p.category || "").toLowerCase().includes(q)
    );
  }, [report.byProduct, productSearch]);

  const maxCategoryRevenue = useMemo(
    () =>
      Math.max(1, ...(report.byCategory || []).map((c: any) => Number(c.revenue) || 0)),
    [report.byCategory]
  );

  const maxPaymentTotal = useMemo(
    () =>
      Math.max(1, ...(report.byPaymentMethod || []).map((pm: any) => Number(pm.total) || 0)),
    [report.byPaymentMethod]
  );

  const handleExportExcel = () => {
    exportToExcel(
      (report.byProduct || []).map((p: any) => ({
        Product: p.title,
        Category: p.category,
        QuantitySold: p.qty,
        Revenue: p.revenue,
        Profit: p.profit,
      })),
      `sales-report-${period}`
    );
  };

  const handleExportCSV = () => {
    exportToCSV(
      (report.byProduct || []).map((p: any) => ({
        Product: p.title,
        Category: p.category,
        QuantitySold: p.qty,
        Revenue: p.revenue,
        Profit: p.profit,
      })),
      `sales-report-${period}`
    );
  };

  const handleExportPDF = () => {
    exportToPDF({
      title: `Sales Report (${period.toUpperCase()})`,
      subtitle: `Channel: ${channel.toUpperCase()}`,
      summary: [
        { label: "Total Sales", value: formatCurrency(s.totalSales || 0) },
        { label: "Total Orders", value: s.totalOrders || 0 },
        { label: "Qty Sold", value: s.totalQuantitySold || 0 },
        { label: "Total Profit", value: formatCurrency(s.totalProfit || 0) },
      ],
      headers: ["Product", "Category", "Qty Sold", "Revenue", "Profit"],
      rows: (report.byProduct || []).map((p: any) => [
        p.title,
        p.category,
        p.qty,
        formatCurrency(p.revenue),
        formatCurrency(p.profit),
      ]),
    });
  };

  return (
    <div className="space-y-4">
      {/* Filter & Export Bar */}
      <div className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[5px] p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {/* Period Tabs */}
          <div className="flex items-center border border-slate-200 dark:border-zinc-700 rounded-[5px] p-0.5 bg-[#FAFBFD] dark:bg-zinc-950/50">
            {(["today", "daily", "monthly", "yearly", "custom"] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className={`px-3 py-1.5 !rounded-[4px] text-xs font-semibold capitalize transition-colors ${
                  period === p
                    ? "bg-indigo-600 text-white"
                    : "text-slate-600 dark:text-zinc-300 hover:text-slate-900"
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          {/* Outlined Channel Selector */}
          <div className="relative w-48">
            <label className="absolute -top-2 left-2.5 z-10 bg-white dark:bg-zinc-900 px-1 !text-[10px] font-semibold !text-slate-500">
              Sales Channel
            </label>
            <ModernSelect
              value={channel}
              onChange={(val) => setChannel(val as any)}
              ariaLabel="Sales Channel"
              className="w-full"
              triggerClassName="w-full h-10 !rounded-[5px] border-slate-200 dark:border-zinc-700 !bg-white dark:!bg-zinc-900 text-xs"
              options={[
                { value: "all", label: "All Channels" },
                { value: "online", label: "Online Sales" },
                { value: "offline", label: "Offline / POS Sales" },
              ]}
            />
          </div>

          {/* Custom Date Range (Outlined) */}
          {period === "custom" && (
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <div className="relative w-52">
                <label className="absolute -top-2 left-2.5 z-10 bg-white dark:bg-zinc-900 px-1 !text-[10px] font-semibold !text-slate-500">
                  Start Date
                </label>
                <ModernDatePicker
                  value={startDate}
                  onChange={setStartDate}
                  presetMode="past"
                  placeholder="Select start date"
                  className="w-full"
                  triggerClassName="w-full h-10 !rounded-[5px] border-slate-200 dark:border-zinc-700 !bg-white dark:!bg-zinc-900 text-xs"
                />
              </div>
              <div className="relative w-52">
                <label className="absolute -top-2 left-2.5 z-10 bg-white dark:bg-zinc-900 px-1 !text-[10px] font-semibold !text-slate-500">
                  End Date
                </label>
                <ModernDatePicker
                  value={endDate}
                  onChange={setEndDate}
                  presetMode="past"
                  placeholder="Select end date"
                  align="right"
                  className="w-full"
                  triggerClassName="w-full h-10 !rounded-[5px] border-slate-200 dark:border-zinc-700 !bg-white dark:!bg-zinc-900 text-xs"
                />
              </div>
              <button
                type="button"
                onClick={fetchReport}
                className="h-10 px-4 !rounded-[5px] bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors"
              >
                Apply
              </button>
            </div>
          )}
        </div>

        {/* Export Actions */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleExportPDF}
            className="inline-flex items-center gap-1.5 h-9 px-3 !rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-50 transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-rose-500" /> PDF
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 h-9 px-3 !rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-50 transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-emerald-600" /> Excel
          </button>
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 h-9 px-3 !rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-50 transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-indigo-600" /> CSV
          </button>
        </div>
      </div>

      {/* Primary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[5px] p-4 flex items-start justify-between gap-3">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Total Sales
            </span>
            <p className="text-xl font-bold text-slate-900 dark:text-zinc-50 mt-1">
              {formatCurrency(s.totalSales || 0)}
            </p>
            <p className="text-[11px] text-slate-400 mt-1">
              Online: {formatCurrency(s.onlineSales || 0)} &bull; Offline:{" "}
              {formatCurrency(s.offlineSales || 0)}
            </p>
          </div>
          <span className="w-9 h-9 rounded-[5px] bg-sky-50 border border-sky-200 text-sky-600 flex items-center justify-center shrink-0">
            <TrendingUp className="w-4 h-4" />
          </span>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[5px] p-4 flex items-start justify-between gap-3">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600">
              Total Profit
            </span>
            <p className="text-xl font-bold text-emerald-600 mt-1">
              {formatCurrency(s.totalProfit || 0)}
            </p>
            <p className="text-[11px] text-slate-400 mt-1">
              {s.totalOrders || 0} orders &bull; {s.totalQuantitySold || 0} pcs sold
            </p>
          </div>
          <span className="w-9 h-9 rounded-[5px] bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0">
            <Wallet className="w-4 h-4" />
          </span>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[5px] p-4 flex items-start justify-between gap-3">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
              Payment Breakdown
            </span>
            <p className="text-xl font-bold text-slate-900 dark:text-zinc-50 mt-1">
              {formatCurrency(s.paidSales || 0)}{" "}
              <span className="text-xs font-normal text-slate-400">Paid</span>
            </p>
            <p className="text-[11px] text-slate-400 mt-1">
              Partial: {formatCurrency(s.partialSales || 0)} &bull; Unpaid:{" "}
              {formatCurrency(s.unpaidSales || 0)}
            </p>
          </div>
          <span className="w-9 h-9 rounded-[5px] bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center shrink-0">
            <CreditCard className="w-4 h-4" />
          </span>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[5px] p-4 flex items-start justify-between gap-3">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-rose-600">
              Returns &amp; Refunds
            </span>
            <p className="text-xl font-bold text-rose-600 mt-1">
              {formatCurrency(s.refundTotal || 0)}
            </p>
            <p className="text-[11px] text-slate-400 mt-1">
              {s.returnedOrdersCount || 0} returned/cancelled orders
            </p>
          </div>
          <span className="w-9 h-9 rounded-[5px] bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
            <RotateCcw className="w-4 h-4" />
          </span>
        </div>
      </div>

      {/* Interactive Chart */}
      <div className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[5px] p-4 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E8EAEF] dark:border-zinc-800">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-zinc-100">
              Online vs Offline Sales &amp; Profit Trajectory
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Revenue comparison across channels alongside net profit
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Custom Legend Pills */}
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-slate-600 dark:text-zinc-300">
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] bg-sky-50 border border-sky-200/70 text-sky-700">
                <span className="w-2 h-2 rounded-full bg-sky-500" />
                Online Sales
              </span>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] bg-indigo-50 border border-indigo-200/70 text-indigo-700">
                <span className="w-2 h-2 rounded-full bg-indigo-600" />
                Offline / POS
              </span>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] bg-emerald-50 border border-emerald-200/70 text-emerald-700">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                Net Profit
              </span>
            </div>

            {/* Chart Type Toggle */}
            <div className="flex items-center border border-slate-200 dark:border-zinc-700 rounded-[5px] p-0.5 bg-[#FAFBFD] dark:bg-zinc-950/50">
              <button
                type="button"
                onClick={() => setChartType("bar")}
                className={`inline-flex items-center gap-1 px-2.5 py-1 !rounded-[4px] text-[11px] font-semibold transition-colors ${
                  chartType === "bar"
                    ? "bg-indigo-600 text-white"
                    : "text-slate-600 dark:text-zinc-300 hover:text-slate-900"
                }`}
              >
                <BarChart3 className="w-3 h-3" /> Bar
              </button>
              <button
                type="button"
                onClick={() => setChartType("area")}
                className={`inline-flex items-center gap-1 px-2.5 py-1 !rounded-[4px] text-[11px] font-semibold transition-colors ${
                  chartType === "area"
                    ? "bg-indigo-600 text-white"
                    : "text-slate-600 dark:text-zinc-300 hover:text-slate-900"
                }`}
              >
                <Activity className="w-3 h-3" /> Area
              </button>
            </div>

            {loading && <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />}
          </div>
        </div>

        <div className="w-full h-72">
          {(report.timeSeries || []).length === 0 ? (
            <div className="w-full h-full rounded-[5px] border border-dashed border-[#E8EAEF] dark:border-zinc-800 bg-[#FAFBFD] dark:bg-zinc-950/40 flex flex-col items-center justify-center text-center p-6">
              <BarChart3 className="w-7 h-7 text-slate-300 mb-1.5" />
              <p className="text-xs font-semibold text-slate-600 dark:text-zinc-300">
                No sales data for this period yet
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Try switching to Monthly, Yearly, or Custom date range.
              </p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              {chartType === "bar" ? (
                <BarChart
                  data={report.timeSeries || []}
                  margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                  barGap={6}
                  barCategoryGap="24%"
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#eef1f6"
                  />
                  <XAxis
                    dataKey="label"
                    stroke="#64748b"
                    fontSize={11}
                    tickLine={false}
                    axisLine={{ stroke: "#E8EAEF" }}
                  />
                  <YAxis
                    stroke="#64748b"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v: number) =>
                      v >= 1000 ? `৳${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k` : `৳${v}`
                    }
                  />
                  <Tooltip
                    cursor={{ fill: "#f8fafc" }}
                    formatter={(value: any, name: any) => [
                      formatCurrency(Number(value) || 0),
                      name,
                    ]}
                    contentStyle={{
                      borderRadius: "5px",
                      border: "1px solid #E8EAEF",
                      boxShadow: "none",
                      fontSize: "12px",
                    }}
                  />
                  <Bar
                    dataKey="online"
                    name="Online Sales"
                    fill="#0ea5e9"
                    barSize={26}
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="offline"
                    name="Offline / POS"
                    fill="#4f46e5"
                    barSize={26}
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="profit"
                    name="Net Profit"
                    fill="#10b981"
                    barSize={26}
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              ) : (
                <AreaChart
                  data={report.timeSeries || []}
                  margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="gradOnline" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="gradOffline" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="gradProfit" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#eef1f6"
                  />
                  <XAxis
                    dataKey="label"
                    stroke="#64748b"
                    fontSize={11}
                    tickLine={false}
                    axisLine={{ stroke: "#E8EAEF" }}
                  />
                  <YAxis
                    stroke="#64748b"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v: number) =>
                      v >= 1000 ? `৳${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k` : `৳${v}`
                    }
                  />
                  <Tooltip
                    formatter={(value: any, name: any) => [
                      formatCurrency(Number(value) || 0),
                      name,
                    ]}
                    contentStyle={{
                      borderRadius: "5px",
                      border: "1px solid #E8EAEF",
                      boxShadow: "none",
                      fontSize: "12px",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="online"
                    name="Online Sales"
                    stroke="#0ea5e9"
                    strokeWidth={2}
                    fill="url(#gradOnline)"
                  />
                  <Area
                    type="monotone"
                    dataKey="offline"
                    name="Offline / POS"
                    stroke="#4f46e5"
                    strokeWidth={2}
                    fill="url(#gradOffline)"
                  />
                  <Area
                    type="monotone"
                    dataKey="profit"
                    name="Net Profit"
                    stroke="#10b981"
                    strokeWidth={2}
                    fill="url(#gradProfit)"
                  />
                </AreaChart>
              )}
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Breakdown Tables: Product-wise + Unified Category & Payment Column */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-7 bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[5px] p-4 space-y-3 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-zinc-100">
                Product-Wise Sales &amp; Profit
              </h3>
              <span className="px-2 py-0.5 rounded-[5px] bg-slate-100 dark:bg-zinc-800 text-[10px] font-bold text-slate-600 dark:text-zinc-300">
                {filteredProducts.length}
              </span>
            </div>

            <div className="relative w-64 rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
              <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[10px] font-semibold !text-slate-500">
                Filter Products
              </label>
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Search product..."
                className="w-full h-9 pl-8 pr-2.5 !bg-transparent !border-0 !ring-0 text-xs text-slate-800 dark:text-zinc-100 focus:!outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto max-h-[520px] border border-[#E8EAEF] dark:border-zinc-800 rounded-[5px]">
            <table className="w-full text-xs text-left">
              <thead className="sticky top-0 z-10">
                <tr className="bg-[#FAFBFD] dark:bg-zinc-800 text-slate-500 uppercase font-mono text-[10px] border-b border-[#E8EAEF] dark:border-zinc-700">
                  <th className="py-2.5 px-3">Product</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3 text-right">Qty</th>
                  <th className="py-2.5 px-3 text-right">Revenue</th>
                  <th className="py-2.5 px-3 text-right">Profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8EAEF] dark:divide-zinc-800">
                {filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-xs text-slate-400">
                      No matching product sales found
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map((p: any, i: number) => (
                    <tr
                      key={i}
                      className="hover:bg-[#FAFBFD] dark:hover:bg-zinc-800/40 transition-colors"
                    >
                      <td className="py-2.5 px-3 font-semibold text-slate-800 dark:text-zinc-100">
                        {p.title}
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="px-2 py-0.5 rounded-[5px] bg-slate-100 dark:bg-zinc-800 text-[10px] font-semibold capitalize text-slate-600 dark:text-zinc-300">
                          {p.category}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono">{p.qty}</td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900 dark:text-zinc-100">
                        {formatCurrency(p.revenue)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-emerald-600 font-semibold">
                        {formatCurrency(p.profit)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              {filteredProducts.length > 0 && (
                <tfoot className="bg-[#FAFBFD] dark:bg-zinc-800/60 border-t border-[#E8EAEF] dark:border-zinc-700 font-mono text-xs">
                  <tr>
                    <td colSpan={2} className="py-2.5 px-3 font-sans font-semibold text-slate-700 dark:text-zinc-200">
                      Total ({filteredProducts.length} items)
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-slate-800 dark:text-zinc-100">
                      {filteredProducts.reduce((acc: number, p: any) => acc + (Number(p.qty) || 0), 0)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-slate-900 dark:text-white">
                      {formatCurrency(
                        filteredProducts.reduce((acc: number, p: any) => acc + (Number(p.revenue) || 0), 0)
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-emerald-600">
                      {formatCurrency(
                        filteredProducts.reduce((acc: number, p: any) => acc + (Number(p.profit) || 0), 0)
                      )}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>

        {/* Unified Right Column: Category-Wise & Payment Method-Wise */}
        <div className="lg:col-span-5 bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[5px] p-4 space-y-4 flex flex-col">
          {/* Category-wise */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-zinc-100">
                Category-Wise Sales
              </h3>
              <span className="px-2 py-0.5 rounded-[5px] bg-slate-100 dark:bg-zinc-800 text-[10px] font-bold text-slate-600 dark:text-zinc-300">
                {(report.byCategory || []).length}
              </span>
            </div>
            {(() => {
              const totalCatRev = Math.max(
                1,
                (report.byCategory || []).reduce(
                  (acc: number, x: any) => acc + (Number(x.revenue) || 0),
                  0
                )
              );
              return (
                <div className="space-y-2 text-xs">
                  {(report.byCategory || []).map((c: any) => {
                    const pct = Math.max(
                      3,
                      Math.round(((Number(c.revenue) || 0) / maxCategoryRevenue) * 100)
                    );
                    const share = Math.round(((Number(c.revenue) || 0) / totalCatRev) * 100);
                    return (
                      <div
                        key={c.category}
                        className="p-2.5 rounded-[5px] border border-[#E8EAEF] dark:border-zinc-800 bg-[#FAFBFD] dark:bg-zinc-800/40 hover:border-indigo-200 transition-colors space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <span className="capitalize font-semibold text-slate-800 dark:text-zinc-100">
                              {c.category}
                            </span>
                            <span className="px-1.5 py-0.5 rounded-[4px] bg-indigo-50 text-indigo-700 text-[10px] font-bold tabular-nums">
                              {share}%
                            </span>
                          </div>
                          <span className="font-mono text-slate-600 dark:text-zinc-300">
                            {c.qty} pcs &bull;{" "}
                            <strong className="text-slate-900 dark:text-white">
                              {formatCurrency(c.revenue)}
                            </strong>
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-slate-200/70 dark:bg-zinc-700 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-indigo-600"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>

          {/* Payment Method-wise */}
          <div className="pt-4 border-t border-[#E8EAEF] dark:border-zinc-800 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-zinc-100">
                Payment Method-Wise Sales
              </h3>
              <span className="px-2 py-0.5 rounded-[5px] bg-slate-100 dark:bg-zinc-800 text-[10px] font-bold text-slate-600 dark:text-zinc-300">
                {(report.byPaymentMethod || []).length}
              </span>
            </div>
            {(() => {
              const totalPm = Math.max(
                1,
                (report.byPaymentMethod || []).reduce(
                  (acc: number, x: any) => acc + (Number(x.total) || 0),
                  0
                )
              );
              return (
                <div className="space-y-2 text-xs">
                  {(report.byPaymentMethod || []).map((pm: any) => {
                    const pct = Math.max(
                      3,
                      Math.round(((Number(pm.total) || 0) / maxPaymentTotal) * 100)
                    );
                    const share = Math.round(((Number(pm.total) || 0) / totalPm) * 100);
                    return (
                      <div
                        key={pm.method}
                        className="p-2.5 rounded-[5px] border border-[#E8EAEF] dark:border-zinc-800 bg-[#FAFBFD] dark:bg-zinc-800/40 hover:border-emerald-200 transition-colors space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <span className="uppercase font-mono font-semibold text-slate-800 dark:text-zinc-100">
                              {pm.method}
                            </span>
                            <span className="px-1.5 py-0.5 rounded-[4px] bg-emerald-50 text-emerald-700 text-[10px] font-bold tabular-nums">
                              {share}%
                            </span>
                          </div>
                          <span className="font-mono text-slate-600 dark:text-zinc-300">
                            {pm.count} orders &bull;{" "}
                            <strong className="text-slate-900 dark:text-white">
                              {formatCurrency(pm.total)}
                            </strong>
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-slate-200/70 dark:bg-zinc-700 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-emerald-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        </div>
      </div>
    </div>
  );
}
