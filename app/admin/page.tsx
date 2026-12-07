import connectToDatabase from "@/lib/db";
import Order from "@/models/Order";
import Product from "@/models/Product";
import User from "@/models/User";
import BulkQuote from "@/models/BulkQuote";
import BulkRequest from "@/models/BulkRequest";
import WholesaleLedger from "@/models/WholesaleLedger";
import MetricCard from "@/components/admin/MetricCard";
import SalesChart from "@/components/admin/SalesChart";
import { formatCurrency, formatDate } from "@/lib/utils";
import Link from "next/link";
import {
  DollarSign,
  ShoppingBag,
  Users,
  FileSpreadsheet,
  AlertTriangle,
  ArrowRight,
  TrendingUp,
  Layers,
  Plus,
  ExternalLink,
  PackageCheck,
  Truck,
  Clock,
  CheckCircle2,
  Building2,
  Calendar,
  Sparkles,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  await connectToDatabase();

  const [
    orders,
    products,
    usersCount,
    wholesaleUsersCount,
    pendingWholesaleUsers,
    pendingQuotes,
    bulkRequests,
    recentOrders,
    ledgerEntries,
  ] = await Promise.all([
    Order.find({}).lean(),
    Product.find({}).select("title slug category subCategory variants variantsStock moq price").lean(),
    User.countDocuments({}),
    User.countDocuments({ accountType: "wholesale", wholesaleStatus: "approved" }),
    User.find({ wholesaleStatus: "pending" }).lean(),
    BulkQuote.find({ status: "pending" }).lean(),
    BulkRequest.find({ status: "new" }).populate("product", "title").lean(),
    Order.find({}).sort({ createdAt: -1 }).limit(6).lean(),
    WholesaleLedger.find({}).lean(),
  ]);

  // Aggregate metrics
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfYear = new Date(now.getFullYear(), 0, 1);

  const activeOrders = orders.filter((o: any) => o.orderStatus !== "cancelled" && !o.isReturned);
  const totalSales = activeOrders.reduce((sum: number, o: any) => sum + (o.totalPrice || 0), 0);
  const todaySales = activeOrders
    .filter((o: any) => new Date(o.createdAt) >= startOfToday)
    .reduce((sum: number, o: any) => sum + (o.totalPrice || 0), 0);
  const monthlySales = activeOrders
    .filter((o: any) => new Date(o.createdAt) >= startOfMonth)
    .reduce((sum: number, o: any) => sum + (o.totalPrice || 0), 0);
  const yearlySales = activeOrders
    .filter((o: any) => new Date(o.createdAt) >= startOfYear)
    .reduce((sum: number, o: any) => sum + (o.totalPrice || 0), 0);

  const retailOrders = activeOrders.filter((o: any) => o.orderType === "retail");
  const bulkOrders = activeOrders.filter((o: any) => o.orderType === "bulk");
  const retailSales = retailOrders.reduce((sum: number, o: any) => sum + (o.totalPrice || 0), 0);
  const bulkSales = bulkOrders.reduce((sum: number, o: any) => sum + (o.totalPrice || 0), 0);

  const onlineSales = activeOrders
    .filter((o: any) => o.salesChannel !== "offline")
    .reduce((sum: number, o: any) => sum + (o.totalPrice || 0), 0);
  const offlineSales = activeOrders
    .filter((o: any) => o.salesChannel === "offline")
    .reduce((sum: number, o: any) => sum + (o.totalPrice || 0), 0);

  const totalProductsSold = activeOrders.reduce(
    (sum: number, o: any) =>
      sum + (o.items || []).reduce((s: number, it: any) => s + (it.quantity || it.qty || 1), 0),
    0
  );

  let totalAvailableStock = 0;
  products.forEach((p: any) => {
    if (p.variants?.length) {
      p.variants.forEach((v: any) => (totalAvailableStock += v.stock || 0));
    } else if (p.variantsStock?.length) {
      p.variantsStock.forEach((vs: any) => (totalAvailableStock += vs.stock || 0));
    }
  });

  // Wholesale Due & Payment Collected
  const totalPaymentCollected =
    ledgerEntries.length > 0
      ? ledgerEntries
          .filter((l: any) => l.type === "payment")
          .reduce((s: number, l: any) => s + (l.credit || 0), 0)
      : bulkOrders.reduce(
          (s: number, o: any) =>
            s + (o.advancePaid || (o.paymentStatus === "paid" ? o.totalPrice : 0)),
          0
        );

  const totalCustomerDue =
    ledgerEntries.length > 0
      ? Math.max(
          0,
          ledgerEntries.reduce((s: number, l: any) => s + (l.debit || 0) - (l.credit || 0), 0)
        )
      : Math.max(0, bulkSales - totalPaymentCollected);

  // Accurate low-stock detection across modern variant matrix & legacy stock
  const lowStockItems: Array<{
    productId: string;
    title: string;
    slug: string;
    category: string;
    sku: string;
    stock: number;
    size?: string;
  }> = [];

  products.forEach((p: any) => {
    if (p.variants && p.variants.length > 0) {
      p.variants.forEach((v: any) => {
        if (v.stock <= 10 && lowStockItems.length < 8) {
          lowStockItems.push({
            productId: p._id.toString(),
            title: p.title,
            slug: p.slug,
            category: p.category,
            sku: v.sku || p.slug,
            stock: v.stock,
            size: v.size,
          });
        }
      });
    } else if (p.variantsStock && p.variantsStock.length > 0) {
      p.variantsStock.forEach((vs: any) => {
        if (vs.stock <= 10 && lowStockItems.length < 8) {
          lowStockItems.push({
            productId: p._id.toString(),
            title: p.title,
            slug: p.slug,
            category: p.category,
            sku: `${p.slug}-${vs.size}`,
            stock: vs.stock,
            size: vs.size,
          });
        }
      });
    }
  });

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-[1500px] mx-auto space-y-6">
      {/* Executive Header & Quick Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-slate-200/90 dark:border-zinc-800">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[24px] font-semibold text-slate-900 dark:text-zinc-50 tracking-tight leading-tight">
              Operations &amp; Financial Dashboard
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-medium bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live Operations
            </span>
            <span className="text-[11px] font-normal text-slate-400">
              {new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
            </span>
          </div>
          <p className="text-xs sm:text-[13px] text-slate-500 dark:text-zinc-400 mt-1">
            Real-time telemetry across online storefront, offline POS, inventory, and wholesale receivables.
          </p>
        </div>

        {/* Quick Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <Link
            href="/admin/pos"
            className="inline-flex items-center gap-1.5 h-9 px-3.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-[5px] transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Open POS</span>
          </Link>
          <Link
            href="/admin/inventory"
            className="inline-flex items-center gap-1.5 h-9 px-3 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-200 text-xs font-medium rounded-[5px] transition-colors"
          >
            <PackageCheck className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>Stock Report</span>
          </Link>
          <Link
            href="/admin/wholesale-ledger"
            className="inline-flex items-center gap-1.5 h-9 px-3 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-200 text-xs font-medium rounded-[5px] transition-colors"
          >
            <Layers className="w-3.5 h-3.5 text-amber-600" />
            <span>Ledger</span>
          </Link>
          <Link
            href="/admin/reports"
            className="inline-flex items-center gap-1.5 h-9 px-3 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-200 text-xs font-medium rounded-[5px] transition-colors"
          >
            <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
            <span>Reports</span>
          </Link>
        </div>
      </div>

      {/* 4 Primary KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <MetricCard
          title="Today / Monthly Sales"
          value={formatCurrency(todaySales)}
          change={`Month: ${formatCurrency(monthlySales)}`}
          isPositive={true}
          icon={DollarSign}
          iconColor="text-emerald-600 dark:text-emerald-400"
          iconBg="bg-emerald-50 dark:bg-emerald-950/40"
          subtext={`Yearly: ${formatCurrency(yearlySales)} • Total: ${formatCurrency(totalSales)}`}
        />
        <MetricCard
          title="Online vs Offline Sales"
          value={formatCurrency(onlineSales + offlineSales)}
          change={`${orders.length} Orders`}
          isPositive={true}
          icon={ShoppingBag}
          iconColor="text-sky-600 dark:text-sky-400"
          iconBg="bg-sky-50 dark:bg-sky-950/40"
          subtext={`Online: ${formatCurrency(onlineSales)} • Offline POS: ${formatCurrency(offlineSales)}`}
        />
        <MetricCard
          title="Inventory & Products Sold"
          value={totalAvailableStock.toLocaleString()}
          change={`${totalProductsSold} Sold`}
          isPositive={true}
          icon={PackageCheck}
          iconColor="text-indigo-600 dark:text-indigo-400"
          iconBg="bg-indigo-50 dark:bg-indigo-950/40"
          subtext={`${lowStockItems.length} low stock alerts • ${usersCount} accounts`}
        />
        <MetricCard
          title="Wholesale & Receivables"
          value={formatCurrency(totalCustomerDue)}
          isPositive={totalCustomerDue === 0}
          icon={FileSpreadsheet}
          iconColor="text-amber-600 dark:text-amber-400"
          iconBg="bg-amber-50 dark:bg-amber-950/40"
          subtext={`Wholesale: ${formatCurrency(bulkSales)} • Collected: ${formatCurrency(totalPaymentCollected)}`}
        />
      </div>

      {/* Action Items / Attention Needed Banner */}
      {(pendingWholesaleUsers.length > 0 || bulkRequests.length > 0) && (
        <div className="bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-800/50 rounded-lg px-4 py-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-md bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400 flex items-center justify-center flex-shrink-0 mt-0.5">
              <Building2 className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-zinc-100">
                  Operations Attention Required
                </h4>
                <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold rounded-md bg-amber-500 text-white">
                  {pendingWholesaleUsers.length + bulkRequests.length} Action{pendingWholesaleUsers.length + bulkRequests.length === 1 ? "" : "s"}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-zinc-400 mt-0.5">
                {pendingWholesaleUsers.length > 0 && `${pendingWholesaleUsers.length} wholesale account application awaiting review. `}
                {bulkRequests.length > 0 && `${bulkRequests.length} B2B custom RFQ waiting for pricing.`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            {pendingWholesaleUsers.length > 0 && (
              <Link
                href="/admin/wholesale"
                className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-md transition-colors shadow-none"
              >
                Review Wholesale
              </Link>
            )}
            {bulkRequests.length > 0 && (
              <Link
                href="/admin/bulk-requests"
                className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white dark:bg-zinc-100 dark:text-zinc-900 text-xs font-semibold rounded-md transition-colors shadow-none"
              >
                Review RFQs
              </Link>
            )}
          </div>
        </div>
      )}

      {/* Main Grid: Revenue Analytics & Inventory Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Sales Chart Section (8 cols) */}
        <div className="lg:col-span-8 bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-lg p-4 shadow-none space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-zinc-800">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-zinc-100">
                Revenue Trajectory & Channel Velocity
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                Monthly performance comparison: Retail Consumer vs B2B Wholesale Volume (BDT)
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 px-2.5 py-0.5 rounded-md">
                B2B +62% YoY
              </span>
            </div>
          </div>

          <SalesChart />
        </div>

        {/* Low Stock Threshold & Health (4 cols) */}
        <div className="lg:col-span-4 bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-lg p-4 shadow-none flex flex-col justify-between space-y-3">
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-500" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-zinc-100">
                  Low Stock Threshold
                </h3>
              </div>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300">
                {lowStockItems.length} Alert{lowStockItems.length === 1 ? "" : "s"}
              </span>
            </div>

            <div className="space-y-1.5">
              {lowStockItems.length === 0 ? (
                <div className="py-6 text-center space-y-2">
                  <CheckCircle2 className="w-7 h-7 text-emerald-500 mx-auto" />
                  <p className="text-xs text-slate-500">
                    All 5,000+ catalog variants are above safety thresholds.
                  </p>
                </div>
              ) : (
                lowStockItems.map((item, idx) => (
                  <div
                    key={`${item.productId}-${idx}`}
                    className="p-2 bg-slate-50/70 dark:bg-zinc-800/40 hover:bg-slate-100/80 dark:hover:bg-zinc-800 border border-slate-200/70 dark:border-zinc-800 rounded-md text-xs space-y-0.5 transition-colors"
                  >
                    <div className="flex justify-between items-start font-semibold text-slate-900 dark:text-zinc-100 gap-2">
                      <span className="truncate">{item.title}</span>
                      <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300 flex-shrink-0">
                        {item.stock} left
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                      <span className="text-[10px]">{item.sku}</span>
                      {item.size && (
                        <span className="font-semibold text-slate-500">Size {item.size}</span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <Link
            href="/admin/products"
            className="block text-center text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 transition-colors pt-1"
          >
            Open Inventory Manager &rarr;
          </Link>
        </div>
      </div>

      {/* Recent Orders Data Table */}
      <div className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-lg p-4 shadow-none space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-2.5 border-b border-slate-100 dark:border-zinc-800 gap-2">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-zinc-100">
              Recent Transactions & Fulfillment
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-zinc-400">
              Latest direct retail customer purchases and commercial B2B invoices.
            </p>
          </div>
          <Link
            href="/admin/orders"
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 flex items-center gap-1 transition-colors"
          >
            <span>View All Orders ({orders.length})</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto border border-slate-200/80 dark:border-zinc-800 rounded-md">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="bg-slate-50/80 dark:bg-zinc-800 border-b border-slate-200/80 dark:border-zinc-700 text-slate-500 uppercase font-mono font-bold tracking-wider text-[10px]">
                <th className="py-2 px-3">Order #</th>
                <th className="py-2 px-3">Customer / Client</th>
                <th className="py-2 px-3">Type</th>
                <th className="py-2 px-3">Status</th>
                <th className="py-2 px-3">Payment</th>
                <th className="py-2 px-3 text-right">Total Amount</th>
                <th className="py-2 px-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
              {recentOrders.map((ord: any) => {
                const isBulk = ord.orderType === "bulk";
                return (
                  <tr
                    key={ord._id}
                    className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/40 transition-colors"
                  >
                    <td className="py-2.5 px-3 font-mono font-bold text-slate-900 dark:text-zinc-100">
                      <Link
                        href={`/admin/orders`}
                        className="hover:text-indigo-600 transition-colors"
                      >
                        #{ord.orderNumber}
                      </Link>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-md bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 font-bold text-[10px] flex items-center justify-center flex-shrink-0">
                          {ord.customerName?.[0] || "C"}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 dark:text-zinc-100 truncate">
                            {ord.customerName}
                          </p>
                          <p className="text-[10px] text-slate-400 truncate">
                            {ord.customerEmail}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`text-[10px] font-mono uppercase font-bold px-1.5 py-0.5 rounded ${
                          isBulk
                            ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
                            : "bg-slate-100 text-slate-700 dark:bg-zinc-800 dark:text-zinc-300"
                        }`}
                      >
                        {ord.orderType || "Retail"}
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`inline-flex items-center gap-1.5 text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded capitalize ${
                          ord.orderStatus === "delivered"
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : ord.orderStatus === "shipped"
                            ? "bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300"
                            : ord.orderStatus === "processing"
                            ? "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                            : "bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-400"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            ord.orderStatus === "delivered"
                              ? "bg-emerald-500"
                              : ord.orderStatus === "shipped"
                              ? "bg-sky-500"
                              : "bg-amber-500"
                          }`}
                        />
                        {ord.orderStatus}
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-1.5 font-mono text-[10px]">
                        <span className="uppercase font-bold text-slate-600 dark:text-zinc-300">
                          {ord.paymentMethod}
                        </span>
                        <span
                          className={`font-bold px-1 py-0.2 rounded ${
                            ord.paymentStatus === "paid"
                              ? "text-emerald-700 dark:text-emerald-400"
                              : ord.paymentStatus === "partial"
                              ? "text-amber-700 dark:text-amber-400"
                              : "text-slate-500"
                          }`}
                        >
                          ({ord.paymentStatus})
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-slate-900 dark:text-zinc-100">
                      {formatCurrency(ord.totalPrice)}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <Link
                        href="/admin/orders"
                        className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 px-2 py-1 rounded hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
                      >
                        Details
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
