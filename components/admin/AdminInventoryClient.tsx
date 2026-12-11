"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpDown,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  History,
  Layers,
  Package,
  PackageCheck,
  Search,
  TrendingUp,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { formatCurrency, formatDate } from "@/lib/utils";
import { exportToExcel, exportToPDF } from "@/lib/exportUtils";
import {
  AdminBadge,
  AdminButton,
  AdminCard,
  AdminEmptyState,
  AdminField,
  AdminIconButton,
  AdminModal,
  AdminStatCard,
  AdminTableWrapper,
  AdminTabs,
} from "@/components/admin/ui/AdminUI";
import { ModernSelect } from "@/components/ui/ModernSelect";

interface ConsolidatedProductGroup {
  productId: string;
  productTitle: string;
  styleId: string;
  variants: any[];
  colorCount: number;
  sizeCount: number;
  totalAvailable: number;
  totalSold: number;
  totalRemaining: number;
  lowStockCount: number;
  outOfStockCount: number;
  stockValue: number;
}

const PAGE_SIZE = 15;

export default function AdminInventoryClient() {
  const [activeTab, setActiveTab] = useState<"consolidated" | "variants" | "movements">(
    "consolidated"
  );
  const [items, setItems] = useState<any[]>([]);
  const [movements, setMovements] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>({
    totalVariants: 0,
    totalRemainingStock: 0,
    totalSoldQty: 0,
    lowStockCount: 0,
    outOfStockCount: 0,
  });
  const [loading, setLoading] = useState(true);

  const [styleIdFilter, setStyleIdFilter] = useState("");
  const [search, setSearch] = useState("");
  const [stockFilter, setStockFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortBy, setSortBy] = useState<
    "newest" | "oldest" | "remaining-desc" | "remaining-asc" | "sold-desc" | "name-asc"
  >("newest");

  const [expandedProducts, setExpandedProducts] = useState<Set<string>>(new Set());
  const [expandedMovements, setExpandedMovements] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(1);

  // Adjustment Modal State
  const [adjustTarget, setAdjustTarget] = useState<any | null>(null);
  const [adjustType, setAdjustType] = useState<
    "stock_in" | "stock_out" | "adjustment" | "damaged"
  >("stock_in");
  const [adjustQty, setAdjustQty] = useState<number>(10);
  const [adjustNote, setAdjustNote] = useState("");
  const [isAdjusting, setIsAdjusting] = useState(false);

  const fetchInventory = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (styleIdFilter) params.set("styleId", styleIdFilter);
      if (search) params.set("search", search);
      if (stockFilter !== "all") params.set("stockFilter", stockFilter);
      if (categoryFilter !== "all") params.set("category", categoryFilter);

      const res = await fetch(`/api/admin/inventory?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to fetch inventory");
      setItems(data.items || []);
      setMovements(data.movements || []);
      setSummary(data.summary || {});
      setPage(1);
    } catch (err: any) {
      toast.error(err.message || "Error loading inventory");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInventory();
  }, [stockFilter, categoryFilter]);

  // Consolidate variants into Product groups
  const groupedProducts = useMemo<ConsolidatedProductGroup[]>(() => {
    const map = new Map<string, any[]>();
    for (const r of items) {
      const key = String(r.productId || r.styleId || r.productTitle);
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(r);
    }

    const groups: ConsolidatedProductGroup[] = [];
    for (const [productId, variants] of Array.from(map.entries())) {
      const first = variants[0];
      const colors = new Set(variants.map((v) => v.color).filter(Boolean));
      const sizes = new Set(variants.map((v) => v.size).filter(Boolean));
      const totalAvailable = variants.reduce((s, v) => s + Number(v.availableQty || 0), 0);
      const totalSold = variants.reduce((s, v) => s + Number(v.soldQty || 0), 0);
      const totalRemaining = variants.reduce((s, v) => s + Number(v.remainingStock || 0), 0);
      const lowStockCount = variants.filter(
        (v) => v.remainingStock > 0 && v.remainingStock <= 10
      ).length;
      const outOfStockCount = variants.filter((v) => v.remainingStock === 0).length;
      const stockValue = variants.reduce(
        (s, v) => s + Number(v.remainingStock || 0) * Number(v.sellingPrice || 0),
        0
      );

      groups.push({
        productId,
        productTitle: first.productTitle,
        styleId: first.styleId,
        createdAt: first.createdAt,
        variants,
        colorCount: colors.size,
        sizeCount: sizes.size,
        totalAvailable,
        totalSold,
        totalRemaining,
        lowStockCount,
        outOfStockCount,
        stockValue,
      } as ConsolidatedProductGroup & { createdAt?: string });
    }
    return groups.sort((a: any, b: any) => {
      if (sortBy === "oldest") {
        return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
      }
      if (sortBy === "remaining-desc") return b.totalRemaining - a.totalRemaining;
      if (sortBy === "remaining-asc") return a.totalRemaining - b.totalRemaining;
      if (sortBy === "sold-desc") return b.totalSold - a.totalSold;
      if (sortBy === "name-asc") return a.productTitle.localeCompare(b.productTitle);
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    });
  }, [items, sortBy]);

  const filteredMovements = useMemo(() => {
    const q = (styleIdFilter || search).trim().toLowerCase();
    if (!q) return movements;
    return movements.filter(
      (m) =>
        m.styleId?.toLowerCase().includes(q) ||
        m.sku?.toLowerCase().includes(q) ||
        m.productTitle?.toLowerCase().includes(q) ||
        m.reference?.toLowerCase().includes(q)
    );
  }, [movements, styleIdFilter, search]);

  const groupedMovements = useMemo(() => {
    const map = new Map<string, any[]>();
    for (const m of filteredMovements) {
      const day = m.createdAt ? new Date(m.createdAt).toISOString().slice(0, 10) : "unknown";
      const key = `${day}::${m.productTitle || m.styleId}::${m.type}::${m.reference || ""}`;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(m);
    }

    return Array.from(map.entries()).map(([key, rows]) => {
      const first = rows[0];
      const totalChange = rows.reduce((s, r) => s + Number(r.quantity || 0), 0);
      const totalPrev = rows.reduce((s, r) => s + Number(r.previousStock || 0), 0);
      const totalNew = rows.reduce((s, r) => s + Number(r.newStock || 0), 0);
      return {
        key,
        date: first.createdAt,
        productTitle: first.productTitle,
        styleId: first.styleId,
        type: first.type,
        reference: first.reference,
        note: first.note,
        performedByName: first.performedByName,
        totalChange,
        totalPrev,
        totalNew,
        rows,
      };
    });
  }, [filteredMovements]);

  // Consolidate variants by Product + Color so All Variants is compact and scannable
  const consolidatedColorVariants = useMemo(() => {
    const map = new Map<string, any>();
    for (const r of items) {
      const key = `${r.productId || r.styleId || r.productTitle}::${r.color || "Default"}`;
      if (!map.has(key)) {
        map.set(key, {
          key,
          productId: r.productId,
          productTitle: r.productTitle,
          styleId: r.styleId,
          color: r.color || "Default",
          totalAvailable: 0,
          totalSold: 0,
          totalRemaining: 0,
          minPrice: Number(r.sellingPrice || 0),
          maxPrice: Number(r.sellingPrice || 0),
          minCost: Number(r.purchasePrice || 0),
          sizes: [],
        });
      }
      const g = map.get(key)!;
      g.sizes.push(r);
      g.totalAvailable += Number(r.availableQty || 0);
      g.totalSold += Number(r.soldQty || 0);
      g.totalRemaining += Number(r.remainingStock || 0);
      const sp = Number(r.sellingPrice || 0);
      if (sp < g.minPrice) g.minPrice = sp;
      if (sp > g.maxPrice) g.maxPrice = sp;
    }
    return Array.from(map.values());
  }, [items]);

  const activeRowsCount =
    activeTab === "consolidated"
      ? groupedProducts.length
      : activeTab === "variants"
      ? consolidatedColorVariants.length
      : groupedMovements.length;

  const totalPages = Math.max(1, Math.ceil(activeRowsCount / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const pagedProducts = useMemo(
    () => groupedProducts.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [groupedProducts, safePage]
  );
  const pagedVariants = useMemo(
    () =>
      consolidatedColorVariants.slice(
        (safePage - 1) * PAGE_SIZE,
        safePage * PAGE_SIZE
      ),
    [consolidatedColorVariants, safePage]
  );
  const pagedMovements = useMemo(
    () => groupedMovements.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [groupedMovements, safePage]
  );

  const toggleProduct = (productId: string) => {
    setExpandedProducts((prev) => {
      const next = new Set(prev);
      if (next.has(productId)) next.delete(productId);
      else next.add(productId);
      return next;
    });
  };

  const handleSubmitAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustTarget) return;
    setIsAdjusting(true);
    try {
      const res = await fetch("/api/admin/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: adjustTarget.productId,
          sku: adjustTarget.sku,
          color: adjustTarget.color,
          size: adjustTarget.size,
          type: adjustType,
          quantity: adjustQty,
          note: adjustNote,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Adjustment failed");
      toast.success(`Stock updated: ${data.previousStock} → ${data.newStock}`);
      setAdjustTarget(null);
      setAdjustNote("");
      fetchInventory();
    } catch (err: any) {
      toast.error(err.message || "Failed to adjust stock");
    } finally {
      setIsAdjusting(false);
    }
  };

  const handleExportExcel = () => {
    exportToExcel(
      items.map((r) => ({
        "Product Name": r.productTitle,
        "Style ID": r.styleId,
        SKU: r.sku,
        Color: r.color,
        Size: r.size,
        "Available Qty": r.availableQty,
        "Sold Qty": r.soldQty,
        "Remaining Stock": r.remainingStock,
        "Purchase Price": r.purchasePrice,
        "Selling Price": r.sellingPrice,
      })),
      "stock-inventory-report",
      "Stock Report"
    );
  };

  const handleExportPDF = () => {
    exportToPDF({
      title: "Stock & Inventory Report",
      subtitle: `Filtered Style ID: ${styleIdFilter || "All"} | Category: ${categoryFilter}`,
      summary: [
        { label: "Total Products", value: groupedProducts.length },
        { label: "Total Variants", value: summary.totalVariants || 0 },
        { label: "Remaining Stock", value: summary.totalRemainingStock || 0 },
        { label: "Total Sold Qty", value: summary.totalSoldQty || 0 },
      ],
      headers: [
        "Product Name",
        "Style ID",
        "SKU",
        "Color",
        "Size",
        "Avail.",
        "Sold",
        "Rem.",
        "Cost",
        "Price",
      ],
      rows: items.map((r) => [
        r.productTitle,
        r.styleId,
        r.sku,
        r.color,
        r.size,
        r.availableQty,
        r.soldQty,
        r.remainingStock,
        formatCurrency(r.purchasePrice),
        formatCurrency(r.sellingPrice),
      ]),
    });
  };

  return (
    <div className="space-y-5">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <AdminStatCard
          label="Products / SKUs"
          value={groupedProducts.length}
          subtext={`${summary.totalVariants || 0} total variants`}
          icon={<Package className="w-4 h-4" />}
          tone="indigo"
        />
        <AdminStatCard
          label="Remaining Stock"
          value={(summary.totalRemainingStock || 0).toLocaleString()}
          subtext="Available units across SKUs"
          icon={<PackageCheck className="w-4 h-4" />}
          tone="sky"
        />
        <AdminStatCard
          label="Total Sold Qty"
          value={(summary.totalSoldQty || 0).toLocaleString()}
          subtext="Fulfilled & POS units"
          icon={<TrendingUp className="w-4 h-4" />}
          tone="emerald"
        />
        <AdminStatCard
          label="Low Stock (≤10)"
          value={summary.lowStockCount || 0}
          subtext="Variants needing restock"
          icon={<AlertTriangle className="w-4 h-4" />}
          tone="amber"
        />
        <AdminStatCard
          label="Out of Stock"
          value={summary.outOfStockCount || 0}
          subtext="Zero-stock variants"
          icon={<XCircle className="w-4 h-4" />}
          tone="rose"
        />
      </div>

      {/* View Switcher + Filters & Export Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1.5 bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[10px] p-1.5">
          {[
            {
              id: "consolidated" as const,
              label: "By Product",
              count: groupedProducts.length,
              icon: <Layers className="w-3.5 h-3.5 shrink-0" />,
            },
            {
              id: "variants" as const,
              label: "All Variants",
              count: items.length,
              icon: <Package className="w-3.5 h-3.5 shrink-0" />,
            },
            {
              id: "movements" as const,
              label: "Movement History",
              count: groupedMovements.length,
              icon: <History className="w-3.5 h-3.5 shrink-0" />,
            },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setActiveTab(t.id);
                setPage(1);
              }}
              className={`inline-flex items-center gap-2 px-3.5 py-2 !rounded-[5px] text-xs font-semibold whitespace-nowrap transition-colors ${
                activeTab === t.id
                  ? "bg-indigo-600 text-white"
                  : "text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800"
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
              <span
                className={`px-1.5 py-0.5 rounded-[4px] text-[10px] font-bold tabular-nums ${
                  activeTab === t.id
                    ? "bg-white/20 text-white"
                    : "bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300"
                }`}
              >
                {t.count}
              </span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportPDF}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 !rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 text-xs font-semibold text-slate-700 dark:text-zinc-200 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            PDF
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 !rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 text-xs font-semibold text-slate-700 dark:text-zinc-200 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Excel
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[10px] p-3.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && fetchInventory()}
              placeholder="Search product, SKU, color..."
              className="w-full h-9 pl-9 pr-4 text-xs !rounded-full border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-800 dark:text-zinc-100 focus:outline-none focus:border-blue-600"
            />
          </div>

          <input
            type="text"
            value={styleIdFilter}
            onChange={(e) => setStyleIdFilter(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && fetchInventory()}
            placeholder="Style ID (e.g. 6400-navy)"
            className="h-9 px-4 text-xs w-full sm:w-44 !rounded-full border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-800 dark:text-zinc-100 focus:outline-none focus:border-blue-600 shrink-0"
          />

          <div className="w-full sm:w-auto shrink-0">
            <ModernSelect
              value={stockFilter}
              onChange={setStockFilter}
              triggerClassName="h-9 !rounded-full px-4"
              options={[
                { value: "all", label: "All Stock Levels" },
                { value: "low", label: "Low Stock (≤ 10)" },
                { value: "out", label: "Out of Stock (0)" },
              ]}
            />
          </div>

          <div className="w-full sm:w-auto shrink-0">
            <ModernSelect
              value={categoryFilter}
              onChange={setCategoryFilter}
              triggerClassName="h-9 !rounded-full px-4"
              options={[
                { value: "all", label: "All Categories" },
                { value: "men", label: "Men" },
                { value: "women", label: "Women" },
                { value: "kids", label: "Kids" },
                { value: "teen", label: "Teen" },
                { value: "sports", label: "Sports" },
              ]}
            />
          </div>

          <div className="w-full sm:w-auto shrink-0">
            <ModernSelect
              value={sortBy}
              onChange={(val) => {
                setSortBy(val as any);
                setPage(1);
              }}
              ariaLabel="Sort inventory"
              align="right"
              triggerClassName="h-9 !rounded-full px-4"
              options={[
                { value: "newest", label: "Sort: Newest (Desc)" },
                { value: "oldest", label: "Sort: Oldest (Asc)" },
                { value: "remaining-desc", label: "Stock: High to Low" },
                { value: "remaining-asc", label: "Stock: Low to High" },
                { value: "sold-desc", label: "Sold: High to Low" },
                { value: "name-asc", label: "Product: A–Z" },
              ]}
            />
          </div>

          <button
            type="button"
            onClick={fetchInventory}
            className="h-9 px-5 !rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors shrink-0"
          >
            Apply
          </button>
        </div>
      </div>

      {/* TABLE 1: CONSOLIDATED BY PRODUCT */}
      {activeTab === "consolidated" && (
        <>
          {loading ? (
            <AdminCard className="py-12 text-center text-xs text-slate-400">
              Loading consolidated stock report...
            </AdminCard>
          ) : pagedProducts.length === 0 ? (
            <AdminEmptyState
              icon={<Package className="w-5 h-5" />}
              title="No matching inventory found"
              description="Try adjusting your search or stock level filters."
            />
          ) : (
            <div className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[10px] overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="bg-slate-50/80 dark:bg-zinc-950/60 border-b border-slate-200 dark:border-zinc-800 text-slate-500 uppercase font-bold tracking-wider text-[10.5px]">
                    <th className="py-3 px-4 w-10"></th>
                    <th className="py-3 px-3">Product &amp; Style ID</th>
                    <th className="py-3 px-3">Variants</th>
                    <th className="py-3 px-3 text-center">Available</th>
                    <th className="py-3 px-3 text-center">Sold</th>
                    <th className="py-3 px-3 text-center">Remaining Stock</th>
                    <th className="py-3 px-3 text-center">Stock Value</th>
                    <th className="py-3 px-3 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Edit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                  {pagedProducts.map((grp) => {
                    const expanded = expandedProducts.has(grp.productId);
                    return (
                      <React.Fragment key={grp.productId}>
                        <tr
                          onClick={() => toggleProduct(grp.productId)}
                          className="hover:bg-slate-50/80 dark:hover:bg-zinc-800/40 cursor-pointer transition-colors"
                        >
                          <td className="py-3.5 px-4 text-slate-400">
                            {expanded ? (
                              <ChevronDown className="w-4 h-4 text-indigo-600" />
                            ) : (
                              <ChevronRight className="w-4 h-4" />
                            )}
                          </td>
                          <td className="py-3.5 px-3">
                            <p className="font-semibold text-[12.5px] text-slate-900 dark:text-zinc-100">
                              {grp.productTitle}
                            </p>
                            <p className="text-[11px] font-mono text-indigo-600 dark:text-indigo-400">
                              {grp.styleId || "—"}
                            </p>
                          </td>
                          <td className="py-3.5 px-3">
                            <AdminBadge variant="neutral">
                              {grp.variants.length} SKUs
                            </AdminBadge>
                            <span className="ml-1.5 text-[11px] text-slate-500">
                              {grp.colorCount} colors • {grp.sizeCount} sizes
                            </span>
                          </td>
                          <td className="py-3.5 px-3 text-center font-mono tabular-nums">
                            {grp.totalAvailable.toLocaleString()}
                          </td>
                          <td className="py-3.5 px-3 text-center font-mono text-emerald-600 font-semibold tabular-nums">
                            {grp.totalSold.toLocaleString()}
                          </td>
                          <td className="py-3.5 px-3 text-center">
                            <AdminBadge
                              variant={
                                grp.totalRemaining === 0
                                  ? "danger"
                                  : grp.lowStockCount > 0
                                  ? "warning"
                                  : "success"
                              }
                              dot
                            >
                              {grp.totalRemaining.toLocaleString()} pcs
                            </AdminBadge>
                          </td>
                          <td className="py-3.5 px-3 text-center font-semibold text-[12.5px] tabular-nums">
                            {formatCurrency(grp.stockValue)}
                          </td>
                          <td className="py-3.5 px-3 text-center">
                            {grp.outOfStockCount > 0 ? (
                              <AdminBadge variant="danger" dot>
                                {grp.outOfStockCount} OOS
                              </AdminBadge>
                            ) : grp.lowStockCount > 0 ? (
                              <AdminBadge variant="warning" dot>
                                {grp.lowStockCount} Low
                              </AdminBadge>
                            ) : (
                              <AdminBadge variant="success" dot>
                                In Stock
                              </AdminBadge>
                            )}
                          </td>
                          <td
                            className="py-3.5 px-4 text-right"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Link
                              href={`/admin/products/${grp.productId}`}
                              title="Edit Product"
                              className="w-8 h-8 inline-flex items-center justify-center !rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-600 dark:text-zinc-300 transition-colors"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </Link>
                          </td>
                        </tr>

                        {/* Expanded SKU Breakdown (Grouped by Color) */}
                        {expanded && (
                          <tr className="bg-slate-50/60 dark:bg-zinc-950/60">
                            <td colSpan={9} className="p-3.5 pl-12">
                              <div className="space-y-2.5">
                                {Array.from(
                                  grp.variants.reduce((acc: Map<string, any[]>, v: any) => {
                                    const c = v.color || "Default";
                                    if (!acc.has(c)) acc.set(c, []);
                                    acc.get(c)!.push(v);
                                    return acc;
                                  }, new Map<string, any[]>())
                                ).map(([colorName, colorVariants]) => {
                                  const colorAvail = colorVariants.reduce(
                                    (s, v) => s + Number(v.availableQty || 0),
                                    0
                                  );
                                  const colorSold = colorVariants.reduce(
                                    (s, v) => s + Number(v.soldQty || 0),
                                    0
                                  );
                                  const colorRem = colorVariants.reduce(
                                    (s, v) => s + Number(v.remainingStock || 0),
                                    0
                                  );

                                  return (
                                    <div
                                      key={colorName}
                                      className="rounded-[10px] border border-[#E8EAEF] dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden"
                                    >
                                      {/* Color Summary Bar */}
                                      <div className="px-3.5 py-2 bg-slate-50/90 dark:bg-zinc-950/60 border-b border-slate-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2">
                                        <div className="flex items-center gap-2">
                                          <span className="text-[12px] font-bold text-slate-900 dark:text-zinc-100">
                                            {colorName}
                                          </span>
                                          <span className="text-[10.5px] font-medium text-slate-500">
                                            ({colorVariants.length} sizes)
                                          </span>
                                        </div>
                                        <div className="flex items-center gap-3 text-[11px]">
                                          <span className="text-slate-500">
                                            Avail:{" "}
                                            <strong className="font-mono text-slate-800 dark:text-zinc-200">
                                              {colorAvail}
                                            </strong>
                                          </span>
                                          <span className="text-slate-500">
                                            Sold:{" "}
                                            <strong className="font-mono text-emerald-600">
                                              {colorSold}
                                            </strong>
                                          </span>
                                          <AdminBadge
                                            variant={
                                              colorRem === 0
                                                ? "danger"
                                                : colorVariants.some(
                                                    (v) => v.remainingStock > 0 && v.remainingStock <= 10
                                                  )
                                                ? "warning"
                                                : "success"
                                            }
                                            dot
                                          >
                                            {colorRem} pcs left
                                          </AdminBadge>
                                        </div>
                                      </div>

                                      {/* Size Rows for this Color */}
                                      <table className="w-full text-[12px]">
                                        <thead>
                                          <tr className="border-b border-slate-100 dark:border-zinc-800 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                            <th className="py-2 px-3.5 text-left">Size</th>
                                            <th className="py-2 px-3.5 text-left">SKU</th>
                                            <th className="py-2 px-3.5 text-center">Available</th>
                                            <th className="py-2 px-3.5 text-center">Sold</th>
                                            <th className="py-2 px-3.5 text-center">Remaining</th>
                                            <th className="py-2 px-3.5 text-center">Cost</th>
                                            <th className="py-2 px-3.5 text-center">Selling</th>
                                            <th className="py-2 px-3.5 text-right">Adjust</th>
                                          </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                                          {colorVariants.map((v, idx) => (
                                            <tr
                                              key={`${v.sku}-${idx}`}
                                              className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/30 transition-colors"
                                            >
                                              <td className="py-2 px-3.5">
                                                <span className="inline-flex items-center px-2 py-0.5 rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-[11px] font-semibold text-slate-700 dark:text-zinc-200">
                                                  {v.size}
                                                </span>
                                              </td>
                                              <td className="py-2 px-3.5 font-mono text-[11.5px] text-slate-600 dark:text-zinc-300">
                                                {v.sku}
                                              </td>
                                              <td className="py-2 px-3.5 text-center font-mono tabular-nums text-slate-700 dark:text-zinc-300">
                                                {v.availableQty}
                                              </td>
                                              <td className="py-2 px-3.5 text-center font-mono tabular-nums font-semibold text-emerald-600">
                                                {v.soldQty}
                                              </td>
                                              <td className="py-2 px-3.5 text-center">
                                                <AdminBadge
                                                  variant={
                                                    v.remainingStock === 0
                                                      ? "danger"
                                                      : v.remainingStock <= 10
                                                      ? "warning"
                                                      : "success"
                                                  }
                                                  dot
                                                >
                                                  {v.remainingStock}
                                                </AdminBadge>
                                              </td>
                                              <td className="py-2 px-3.5 text-center font-mono tabular-nums text-slate-500">
                                                {formatCurrency(v.purchasePrice)}
                                              </td>
                                              <td className="py-2 px-3.5 text-center font-mono tabular-nums font-semibold text-slate-900 dark:text-zinc-100">
                                                {formatCurrency(v.sellingPrice)}
                                              </td>
                                              <td className="py-2 px-3.5 text-right">
                                                <button
                                                  type="button"
                                                  title="Adjust Stock"
                                                  aria-label={`Adjust stock for ${v.sku}`}
                                                  onClick={() => setAdjustTarget(v)}
                                                  className="w-7 h-7 inline-flex items-center justify-center !rounded-[5px] border border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/40 hover:bg-indigo-100 text-indigo-600 dark:text-indigo-400 transition-colors"
                                                >
                                                  <ArrowUpDown className="w-3.5 h-3.5" />
                                                </button>
                                              </td>
                                            </tr>
                                          ))}
                                        </tbody>
                                      </table>
                                    </div>
                                  );
                                })}
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {/* TABLE 2: ALL VARIANTS (CONSOLIDATED BY PRODUCT + COLOR) */}
      {activeTab === "variants" && (
        <div className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[10px] overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="bg-slate-50/80 dark:bg-zinc-950/60 border-b border-slate-200 dark:border-zinc-800 text-slate-500 uppercase font-bold tracking-wider text-[10.5px]">
                <th className="py-3 px-4">Product</th>
                <th className="py-3 px-3">Color</th>
                <th className="py-3 px-3">Sizes &amp; Stock (Click to Adjust)</th>
                <th className="py-3 px-3 text-center">Available</th>
                <th className="py-3 px-3 text-center">Sold</th>
                <th className="py-3 px-3 text-center">Remaining</th>
                <th className="py-3 px-4 text-center">Selling / Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
              {pagedVariants.map((grp, idx) => {
                const prev = idx > 0 ? pagedVariants[idx - 1] : null;
                const isSameProductAsPrev =
                  prev &&
                  (prev.productId
                    ? prev.productId === grp.productId
                    : prev.productTitle === grp.productTitle);

                return (
                  <tr
                    key={grp.key}
                    className={`hover:bg-slate-50/70 dark:hover:bg-zinc-800/40 transition-colors ${
                      !isSameProductAsPrev && idx > 0
                        ? "border-t-2 border-slate-200/80 dark:border-zinc-700"
                        : ""
                    }`}
                  >
                    <td className="py-3 px-4 align-top">
                      {!isSameProductAsPrev ? (
                        <div>
                          <p className="font-semibold text-[12.5px] text-slate-900 dark:text-zinc-100">
                            {grp.productTitle}
                          </p>
                          <p className="text-[11px] font-mono text-indigo-600 dark:text-indigo-400">
                            {grp.styleId}
                          </p>
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-300 dark:text-zinc-600 pl-2">
                          ↳
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 align-top">
                      <p className="font-semibold text-[12px] text-slate-800 dark:text-zinc-200">
                        {grp.color}
                      </p>
                      <span className="text-[10.5px] text-slate-400">
                        {grp.sizes.length} sizes
                      </span>
                    </td>
                    <td className="py-3 px-3 align-top">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {grp.sizes.map((v: any, sIdx: number) => {
                          const isOut = v.remainingStock === 0;
                          const isLow = v.remainingStock > 0 && v.remainingStock <= 10;
                          return (
                            <button
                              key={`${v.sku}-${sIdx}`}
                              type="button"
                              onClick={() => setAdjustTarget(v)}
                              title={`SKU: ${v.sku} • Click to adjust stock`}
                              className={`inline-flex items-center gap-1 px-2 py-1 !rounded-[5px] border text-[11px] font-semibold transition-colors ${
                                isOut
                                  ? "bg-rose-50/80 border-rose-200 text-rose-700 hover:bg-rose-100"
                                  : isLow
                                  ? "bg-amber-50/80 border-amber-200 text-amber-800 hover:bg-amber-100"
                                  : "bg-slate-50 border-slate-200 text-slate-700 hover:border-indigo-400 hover:bg-indigo-50/50 dark:bg-zinc-800 dark:border-zinc-700 dark:text-zinc-200"
                              }`}
                            >
                              <span>{v.size}</span>
                              <span
                                className={`font-mono text-[10px] ${
                                  isOut
                                    ? "text-rose-600"
                                    : isLow
                                    ? "text-amber-700"
                                    : "text-emerald-600"
                                }`}
                              >
                                ({v.remainingStock})
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-center font-mono tabular-nums text-slate-700 dark:text-zinc-300 align-top">
                      {grp.totalAvailable}
                    </td>
                    <td className="py-3 px-3 text-center font-mono tabular-nums text-emerald-600 font-semibold align-top">
                      {grp.totalSold}
                    </td>
                    <td className="py-3 px-3 text-center align-top">
                      <AdminBadge
                        variant={
                          grp.totalRemaining === 0
                            ? "danger"
                            : grp.sizes.some(
                                (v: any) => v.remainingStock > 0 && v.remainingStock <= 10
                              )
                            ? "warning"
                            : "success"
                        }
                        dot
                      >
                        {grp.totalRemaining} pcs
                      </AdminBadge>
                    </td>
                    <td className="py-3 px-4 text-center tabular-nums align-top">
                      <p className="font-mono font-bold text-[12.5px] text-slate-900 dark:text-zinc-100">
                        {grp.minPrice === grp.maxPrice
                          ? formatCurrency(grp.minPrice)
                          : `${formatCurrency(grp.minPrice)}–${formatCurrency(grp.maxPrice)}`}
                      </p>
                      <p className="font-mono text-[10.5px] text-slate-400">
                        Cost: {formatCurrency(grp.minCost)}
                      </p>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* TABLE 3: MOVEMENT HISTORY (CONSOLIDATED & PAGINATED) */}
      {activeTab === "movements" && (
        <AdminTableWrapper>
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="bg-slate-50 dark:bg-zinc-950/60 border-b border-slate-200 dark:border-zinc-800 text-slate-500 uppercase font-semibold text-[10px]">
                <th className="py-3 px-4 w-10"></th>
                <th className="py-3 px-3">Date</th>
                <th className="py-3 px-3">Product / Style ID</th>
                <th className="py-3 px-3">SKUs</th>
                <th className="py-3 px-3">Type</th>
                <th className="py-3 px-3 text-right">Total Change</th>
                <th className="py-3 px-3 text-right">Stock (Prev → New)</th>
                <th className="py-3 px-3">Reference / Note</th>
                <th className="py-3 px-3">By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
              {pagedMovements.map((grp) => {
                const expanded = expandedMovements.has(grp.key);
                const multi = grp.rows.length > 1;
                return (
                  <React.Fragment key={grp.key}>
                    <tr
                      onClick={() => {
                        if (!multi) return;
                        setExpandedMovements((prev) => {
                          const next = new Set(prev);
                          if (next.has(grp.key)) next.delete(grp.key);
                          else next.add(grp.key);
                          return next;
                        });
                      }}
                      className={`hover:bg-slate-50/70 dark:hover:bg-zinc-800/40 transition-colors ${
                        multi ? "cursor-pointer" : ""
                      }`}
                    >
                      <td className="py-2.5 px-4 text-slate-400">
                        {multi ? (
                          expanded ? (
                            <ChevronDown className="w-4 h-4 text-indigo-600" />
                          ) : (
                            <ChevronRight className="w-4 h-4" />
                          )
                        ) : null}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500">
                        {formatDate(grp.date)}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-900 dark:text-zinc-100">
                          {grp.productTitle}
                        </div>
                        <div className="text-[10px] font-mono text-indigo-600">
                          {grp.styleId}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 font-mono">
                        {multi ? (
                          <AdminBadge variant="neutral">{grp.rows.length} SKUs</AdminBadge>
                        ) : (
                          grp.rows[0]?.sku
                        )}
                      </td>
                      <td className="py-2.5 px-3">
                        <AdminBadge variant="neutral">
                          {String(grp.type || "").replace("_", " ")}
                        </AdminBadge>
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono font-bold ${
                          grp.totalChange >= 0 ? "text-emerald-600" : "text-rose-600"
                        }`}
                      >
                        {grp.totalChange >= 0 ? `+${grp.totalChange}` : grp.totalChange}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono">
                        {grp.totalPrev} → <strong>{grp.totalNew}</strong>
                      </td>
                      <td className="py-2.5 px-3 text-slate-500">
                        {grp.reference} {grp.note ? `(${grp.note})` : ""}
                      </td>
                      <td className="py-2.5 px-3 text-slate-500">{grp.performedByName}</td>
                    </tr>

                    {expanded && multi && (
                      <tr className="bg-slate-50/70 dark:bg-zinc-950/60">
                        <td colSpan={9} className="p-3 pl-12">
                          <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
                            <table className="w-full text-[11.5px]">
                              <thead>
                                <tr className="bg-slate-50 dark:bg-zinc-950/50 border-b border-slate-200 dark:border-zinc-800 text-[10px] uppercase text-slate-500">
                                  <th className="py-2 px-3">SKU</th>
                                  <th className="py-2 px-3">Color</th>
                                  <th className="py-2 px-3">Size</th>
                                  <th className="py-2 px-3 text-right">Change</th>
                                  <th className="py-2 px-3 text-right">Prev → New</th>
                                  <th className="py-2 px-3">Time</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                                {grp.rows.map((r: any) => (
                                  <tr key={r._id}>
                                    <td className="py-2 px-3 font-mono">{r.sku}</td>
                                    <td className="py-2 px-3">{r.color || "—"}</td>
                                    <td className="py-2 px-3 font-semibold">{r.size || "—"}</td>
                                    <td
                                      className={`py-2 px-3 text-right font-mono font-bold ${
                                        r.quantity >= 0 ? "text-emerald-600" : "text-rose-600"
                                      }`}
                                    >
                                      {r.quantity >= 0 ? `+${r.quantity}` : r.quantity}
                                    </td>
                                    <td className="py-2 px-3 text-right font-mono">
                                      {r.previousStock} → <strong>{r.newStock}</strong>
                                    </td>
                                    <td className="py-2 px-3 text-slate-500">
                                      {formatDate(r.createdAt)}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </AdminTableWrapper>
      )}

      {/* Pagination Bar */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
          <span>
            Showing {(safePage - 1) * PAGE_SIZE + 1}–
            {Math.min(safePage * PAGE_SIZE, activeRowsCount)} of {activeRowsCount}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="h-8 px-3 !rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 disabled:opacity-45 inline-flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-zinc-200 transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Prev
            </button>
            <span className="px-2.5 font-medium text-slate-700 dark:text-zinc-300">
              Page {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="h-8 px-3 !rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 disabled:opacity-45 inline-flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-zinc-200 transition-colors"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Stock Adjustment Modal */}
      <AdminModal
        open={Boolean(adjustTarget)}
        onClose={() => setAdjustTarget(null)}
        title={adjustTarget ? `Adjust Stock — ${adjustTarget.sku}` : "Adjust Stock"}
        subtitle={
          adjustTarget
            ? `${adjustTarget.productTitle} (${adjustTarget.color} / ${adjustTarget.size})`
            : undefined
        }
        footer={
          <>
            <button
              type="button"
              onClick={() => setAdjustTarget(null)}
              className="h-9 px-4 !rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 text-xs font-semibold text-slate-700 dark:text-zinc-200 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isAdjusting}
              onClick={handleSubmitAdjustment as any}
              className="h-9 px-4 !rounded-[5px] bg-indigo-600 hover:bg-indigo-700 text-xs font-semibold text-white transition-colors disabled:opacity-50"
            >
              {isAdjusting ? "Saving..." : "Save Stock Movement"}
            </button>
          </>
        }
      >
        <form onSubmit={handleSubmitAdjustment} className="space-y-4 pt-1 text-xs">
          <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900">
            <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500 z-10">
              Movement Type
            </label>
            <ModernSelect
              value={adjustType}
              onChange={(v: string) => setAdjustType(v as any)}
              triggerClassName="h-11 !border-0 !ring-0 !rounded-[5px]"
              options={[
                { value: "stock_in", label: "Stock In (Restock / Purchase)" },
                { value: "stock_out", label: "Stock Out" },
                { value: "damaged", label: "Damaged / Write-Off" },
                { value: "adjustment", label: "Manual Adjustment (+/-)" },
              ]}
            />
          </div>
          <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
            <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
              Quantity
            </label>
            <input
              type="number"
              value={adjustQty}
              onChange={(e) => setAdjustQty(Number(e.target.value))}
              required
              className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] focus:!outline-none"
            />
          </div>
          <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
            <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
              Note / Reason
            </label>
            <input
              type="text"
              value={adjustNote}
              onChange={(e) => setAdjustNote(e.target.value)}
              placeholder="e.g. New supplier batch or damaged units"
              className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] focus:!outline-none"
            />
          </div>
        </form>
      </AdminModal>
    </div>
  );
}
