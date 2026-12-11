"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  ShoppingCart,
  Plus,
  Trash2,
  Search,
  CheckCircle2,
  RotateCcw,
  Printer,
  Store,
  Globe,
  Loader2,
  Download,
  Package,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { toast } from "sonner";
import { formatCurrency, formatDate } from "@/lib/utils";
import { exportToPDF, exportToExcel, exportToCSV } from "@/lib/exportUtils";
import { AdminBadge, AdminStatCard } from "./ui/AdminUI";
import { ModernSelect } from "@/components/ui/ModernSelect";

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

interface AdminPOSClientProps {
  initialProducts: any[];
  initialCustomers: any[];
  initialOrders: any[];
}

export default function AdminPOSClient({
  initialProducts,
  initialCustomers,
  initialOrders,
}: AdminPOSClientProps) {
  const [activeTab, setActiveTab] = useState<"create" | "history">("create");
  const [products, setProducts] = useState<any[]>(initialProducts);
  const [orders, setOrders] = useState<any[]>(initialOrders);

  // Create Sale State
  const [salesChannel, setSalesChannel] = useState<"offline" | "online">("offline");
  const [orderType, setOrderType] = useState<"retail" | "bulk">("retail");
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [customerName, setCustomerName] = useState("Walk-In Customer");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [discountMode, setDiscountMode] = useState<"direct" | "percentage">("direct");
  const [discountInput, setDiscountInput] = useState<number>(0);
  const [taxAmount, setTaxAmount] = useState<number>(0);
  const [shippingFee, setShippingFee] = useState<number>(0);
  const [paidAmount, setPaidAmount] = useState<string>("");
  const [notes, setNotes] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [subCategoryFilter, setSubCategoryFilter] = useState("all");
  const [productSort, setProductSort] = useState<"newest" | "oldest" | "price-asc" | "price-desc" | "name-asc">("newest");
  const [selectedColorByProduct, setSelectedColorByProduct] = useState<Record<string, string>>({});
  const [catalogPage, setCatalogPage] = useState(1);
  const PRODUCTS_PER_PAGE = 6;
  const [cart, setCart] = useState<any[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // History Filters
  const [channelFilter, setChannelFilter] = useState<"all" | "online" | "offline">("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [historySearch, setHistorySearch] = useState("");

  // Group product variants by product -> color -> sizes so products don't repeat
  const groupedCatalog = useMemo(() => {
    return products
      .map((p) => {
        const basePrice = p.salePrice || p.basePrice || p.price || 0;
        const styleId = p.styleId || p.slug;
        const variantsList: any[] = [];

        if (p.variants && p.variants.length > 0) {
          p.variants.forEach((v: any) => {
            const colorObj = (p.colors || []).find(
              (c: any) => c._id === v.colorId || c.name === v.colorId
            );
            variantsList.push({
              key: `${p._id}_${v.sku}`,
              productId: p._id,
              title: p.title,
              category: p.category || "",
              image: colorObj?.images?.[0] || p.images?.[0] || "",
              colorHex: colorObj?.hex || colorObj?.code || "",
              styleId,
              sku: v.sku,
              color: colorObj?.name || v.colorId || "Default",
              size: v.size,
              stock: v.stock || 0,
              unitPrice: v.priceOverride ?? basePrice,
            });
          });
        } else if (p.variantsStock && p.variantsStock.length > 0) {
          p.variantsStock.forEach((vs: any) => {
            const colorObj = (p.colors || []).find((c: any) => c.name === vs.color);
            variantsList.push({
              key: `${p._id}_${vs.color}_${vs.size}`,
              productId: p._id,
              title: p.title,
              category: p.category || "",
              image: colorObj?.images?.[0] || p.images?.[0] || "",
              colorHex: colorObj?.hex || colorObj?.code || "",
              styleId,
              sku: `${styleId}-${vs.color}-${vs.size}`,
              color: vs.color || "Default",
              size: vs.size,
              stock: vs.stock || 0,
              unitPrice: basePrice,
            });
          });
        }

        if (variantsList.length === 0) return null;

        const colorMap = new Map<
          string,
          { name: string; hex: string; image: string; sizes: any[] }
        >();
        variantsList.forEach((v) => {
          const existing = colorMap.get(v.color);
          if (existing) {
            existing.sizes.push(v);
          } else {
            colorMap.set(v.color, {
              name: v.color,
              hex: v.colorHex,
              image: v.image,
              sizes: [v],
            });
          }
        });

        const totalStock = variantsList.reduce((sum, v) => sum + (v.stock || 0), 0);
        const prices = variantsList.map((v) => Number(v.unitPrice || 0));
        const minPrice = Math.min(...prices);
        const maxPrice = Math.max(...prices);

        return {
          _id: p._id,
          title: p.title,
          styleId,
          category: p.category || "",
          subCategory: p.subCategory || "",
          defaultImage: p.images?.[0] || variantsList[0]?.image || "",
          totalStock,
          minPrice,
          maxPrice,
          createdAt: p.createdAt,
          colorGroups: Array.from(colorMap.values()),
          variantsList,
        };
      })
      .filter(Boolean) as any[];
  }, [products]);

  const categoryOptions = useMemo(() => {
    const unique = Array.from(
      new Set(groupedCatalog.map((p) => p.category).filter(Boolean))
    ).sort();
    return [
      { value: "all", label: "All Categories" },
      ...unique.map((c) => ({
        value: c,
        label: c.charAt(0).toUpperCase() + c.slice(1),
      })),
    ];
  }, [groupedCatalog]);

  const productTypeOptions = useMemo(() => {
    const source =
      categoryFilter === "all"
        ? groupedCatalog
        : groupedCatalog.filter((p) => p.category === categoryFilter);
    const unique = Array.from(
      new Set(source.map((p) => p.subCategory).filter(Boolean))
    ).sort();
    return [
      { value: "all", label: "All Product Types" },
      ...unique.map((t) => ({ value: t, label: t })),
    ];
  }, [groupedCatalog, categoryFilter]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    const list = groupedCatalog.filter((p) => {
      if (categoryFilter !== "all" && p.category !== categoryFilter) return false;
      if (subCategoryFilter !== "all" && p.subCategory !== subCategoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.styleId.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.subCategory.toLowerCase().includes(q) ||
        p.variantsList.some(
          (v: any) =>
            v.sku.toLowerCase().includes(q) || v.color.toLowerCase().includes(q)
        )
      );
    });
    return [...list].sort((a, b) => {
      if (productSort === "oldest") {
        return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
      }
      if (productSort === "price-asc") return a.minPrice - b.minPrice;
      if (productSort === "price-desc") return b.minPrice - a.minPrice;
      if (productSort === "name-asc") return a.title.localeCompare(b.title);
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    });
  }, [groupedCatalog, productSearch, categoryFilter, subCategoryFilter, productSort]);

  const totalCatalogPages = Math.max(
    1,
    Math.ceil(filteredProducts.length / PRODUCTS_PER_PAGE)
  );
  const safeCatalogPage = Math.min(catalogPage, totalCatalogPages);
  const paginatedProducts = useMemo(() => {
    const start = (safeCatalogPage - 1) * PRODUCTS_PER_PAGE;
    return filteredProducts.slice(start, start + PRODUCTS_PER_PAGE);
  }, [filteredProducts, safeCatalogPage]);

  const handleCustomerSelect = (cid: string) => {
    setSelectedCustomerId(cid);
    const cust = initialCustomers.find((c) => c._id === cid);
    if (cust) {
      setCustomerName(cust.businessName || cust.name);
      setCustomerEmail(cust.email || "");
      setCustomerPhone(cust.phone || "");
      setOrderType("bulk");
    } else {
      setCustomerName("Walk-In Customer");
      setCustomerEmail("");
      setCustomerPhone("");
    }
  };

  const addToCart = (variant: any) => {
    if (variant.stock <= 0) {
      toast.error(`Out of stock for ${variant.title} (${variant.color} / ${variant.size})`);
      return;
    }
    setCart((prev) => {
      const existing = prev.find((i) => i.key === variant.key);
      if (existing) {
        if (existing.quantity + 1 > variant.stock) {
          toast.error(`Only ${variant.stock} units available in stock`);
          return prev;
        }
        return prev.map((i) =>
          i.key === variant.key ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { ...variant, quantity: 1 }];
    });
  };

  const updateCartItem = (key: string, field: "quantity" | "unitPrice", value: number) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.key !== key) return item;
        if (field === "quantity") {
          if (value > item.stock) {
            toast.error(`Cannot exceed available stock (${item.stock})`);
            return item;
          }
          return { ...item, quantity: Math.max(1, value) };
        }
        return { ...item, unitPrice: Math.max(0, value) };
      })
    );
  };

  const subtotal = cart.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const discountAmount =
    discountMode === "percentage"
      ? Math.round((subtotal * (Math.min(100, Math.max(0, discountInput)) / 100)) * 100) / 100
      : Math.max(0, discountInput);
  const grandTotal = Math.max(0, subtotal - discountAmount + taxAmount + shippingFee);
  const effectivePaid = paidAmount === "" ? grandTotal : Math.min(grandTotal, Math.max(0, Number(paidAmount)));
  const dueBalance = Math.max(0, grandTotal - effectivePaid);

  const handleCompleteSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) {
      toast.error("Please add at least one product to the sale");
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/admin/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: selectedCustomerId || undefined,
          customerName,
          customerEmail,
          customerPhone,
          salesChannel,
          orderType,
          paymentMethod,
          discountAmount,
          taxAmount,
          shippingFee,
          paidAmount: paidAmount === "" ? grandTotal : Number(paidAmount),
          notes,
          items: cart,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to complete sale");

      toast.success(`Sale #${data.orderNumber} completed!`);
      setOrders((prev) => [data, ...prev]);

      // Sync local product stock immediately
      setProducts((prevProducts) =>
        prevProducts.map((p) => {
          const soldForProduct = cart.filter((c) => c.productId === p._id);
          if (soldForProduct.length === 0) return p;
          if (p.variants?.length) {
            return {
              ...p,
              variants: p.variants.map((v: any) => {
                const match = soldForProduct.find((s) => s.sku === v.sku);
                return match ? { ...v, stock: Math.max(0, v.stock - match.quantity) } : v;
              }),
            };
          }
          return p;
        })
      );

      setCart([]);
      setPaidAmount("");
      setDiscountInput(0);
      setTaxAmount(0);
      setNotes("");
    } catch (err: any) {
      toast.error(err.message || "Sale failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReturnOrder = async (orderId: string, orderNumber: string) => {
    const reason = prompt(`Enter return/refund reason for #${orderNumber}:`, "Customer return");
    if (!reason) return;
    try {
      const res = await fetch(`/api/admin/sales/${orderId}/return`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to process return");
      setOrders((prev) => prev.map((o) => (o._id === orderId ? data : o)));
      toast.success(`Return processed & stock restored for #${orderNumber}`);
    } catch (err: any) {
      toast.error(err.message || "Return failed");
    }
  };

  const printReceipt = (order: any) => {
    exportToPDF({
      title: `Sales Receipt — ${order.invoiceNumber || order.orderNumber}`,
      subtitle: `Channel: ${(order.salesChannel || "online").toUpperCase()} | Customer: ${order.customerName}`,
      summary: [
        { label: "Order #", value: order.orderNumber },
        { label: "Payment Method", value: String(order.paymentMethod).toUpperCase() },
        { label: "Paid", value: formatCurrency(order.advancePaid ?? order.totalPrice) },
        { label: "Due Balance", value: formatCurrency(order.dueBalance ?? 0) },
      ],
      headers: ["Product", "SKU", "Color / Size", "Qty", "Unit Price", "Total"],
      rows: (order.items || []).map((it: any) => [
        it.title,
        it.sku || "-",
        `${it.color || "-"} / ${it.size || "-"}`,
        it.quantity || it.qty || 1,
        formatCurrency(it.unitPrice || it.price || 0),
        formatCurrency((it.unitPrice || it.price || 0) * (it.quantity || it.qty || 1)),
      ]),
    });
  };

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const ch = o.salesChannel === "offline" ? "offline" : "online";
      if (channelFilter !== "all" && ch !== channelFilter) return false;
      if (statusFilter !== "all" && o.paymentStatus !== statusFilter) return false;
      if (historySearch.trim()) {
        const q = historySearch.toLowerCase();
        return (
          o.orderNumber?.toLowerCase().includes(q) ||
          o.invoiceNumber?.toLowerCase().includes(q) ||
          o.customerName?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [orders, channelFilter, statusFilter, historySearch]);

  const onlineTotal = orders
    .filter((o) => o.salesChannel !== "offline" && o.orderStatus !== "cancelled")
    .reduce((s, o) => s + (o.totalPrice || 0), 0);
  const offlineTotal = orders
    .filter((o) => o.salesChannel === "offline" && o.orderStatus !== "cancelled")
    .reduce((s, o) => s + (o.totalPrice || 0), 0);

  return (
    <div className="space-y-5">
      {/* Channel Comparison KPI Strip + Tab Switcher */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
        <AdminStatCard
          label="Online Channel Sales"
          value={formatCurrency(onlineTotal)}
          subtext="Website & wholesale orders"
          icon={<Globe className="w-4 h-4" />}
          tone="sky"
        />

        <AdminStatCard
          label="Offline / POS Sales"
          value={formatCurrency(offlineTotal)}
          subtext="In-store & counter sales"
          icon={<Store className="w-4 h-4" />}
          tone="indigo"
        />

        <div className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[10px] p-2 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("create")}
            className={`flex-1 h-full py-2.5 px-3 !rounded-[5px] text-[13.5px] font-semibold transition-colors whitespace-nowrap ${
              activeTab === "create"
                ? "bg-indigo-600 text-white"
                : "text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800"
            }`}
          >
            New POS / Channel Sale
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("history")}
            className={`flex-1 h-full py-2.5 px-3 !rounded-[5px] text-[13.5px] font-semibold transition-colors whitespace-nowrap ${
              activeTab === "history"
                ? "bg-indigo-600 text-white"
                : "text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800"
            }`}
          >
            Sales History ({orders.length})
          </button>
        </div>
      </div>

      {activeTab === "create" ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left: Product Catalog Picker */}
          <div className="xl:col-span-7 bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[10px] p-4 space-y-4">
            <div className="space-y-3 pb-3 border-b border-slate-100 dark:border-zinc-800">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-[14px] font-bold text-slate-900 dark:text-zinc-50">
                    Select Products &amp; Variants
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Pick a color and click any size pill to add to order
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative flex-1 min-w-[180px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={productSearch}
                    onChange={(e) => {
                      setProductSearch(e.target.value);
                      setCatalogPage(1);
                    }}
                    placeholder="Search by title, Style ID, or SKU..."
                    className="w-full h-9 pl-9 pr-4 text-xs !rounded-full border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus:outline-none focus:border-blue-600"
                  />
                </div>

                <div className="w-full sm:w-auto shrink-0">
                  <ModernSelect
                    value={categoryFilter}
                    onChange={(val) => {
                      setCategoryFilter(val);
                      setSubCategoryFilter("all");
                      setCatalogPage(1);
                    }}
                    ariaLabel="Filter by product category"
                    triggerClassName="h-9 !rounded-full px-4"
                    options={categoryOptions}
                  />
                </div>

                <div className="w-full sm:w-auto shrink-0">
                  <ModernSelect
                    value={subCategoryFilter}
                    onChange={(val) => {
                      setSubCategoryFilter(val);
                      setCatalogPage(1);
                    }}
                    ariaLabel="Filter by product type"
                    align="right"
                    triggerClassName="h-9 !rounded-full px-4"
                    options={productTypeOptions}
                  />
                </div>

                <div className="w-full sm:w-auto shrink-0">
                  <ModernSelect
                    value={productSort}
                    onChange={(val) => {
                      setProductSort(val as any);
                      setCatalogPage(1);
                    }}
                    ariaLabel="Sort products"
                    align="right"
                    triggerClassName="h-9 !rounded-full px-4"
                    options={[
                      { value: "newest", label: "Sort: Newest (Desc)" },
                      { value: "oldest", label: "Sort: Oldest (Asc)" },
                      { value: "price-desc", label: "Price: High to Low" },
                      { value: "price-asc", label: "Price: Low to High" },
                      { value: "name-asc", label: "Name: A–Z" },
                    ]}
                  />
                </div>
              </div>
            </div>

            {paginatedProducts.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">
                No products match your search.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {paginatedProducts.map((prod) => {
                  const activeColorName =
                    selectedColorByProduct[prod._id] || prod.colorGroups[0]?.name;
                  const activeColorGroup =
                    prod.colorGroups.find((cg: any) => cg.name === activeColorName) ||
                    prod.colorGroups[0];
                  const cardImage = activeColorGroup?.image || prod.defaultImage;

                  return (
                    <div
                      key={prod._id}
                      className="p-3.5 rounded-[10px] border border-[#E8EAEF] dark:border-zinc-800 bg-white dark:bg-zinc-900 flex flex-col justify-between gap-3 hover:border-slate-300 dark:hover:border-zinc-700 transition-colors"
                    >
                      {/* Product Header */}
                      <div className="flex items-start gap-2.5">
                        {cardImage ? (
                          <img
                            src={cardImage}
                            alt={prod.title}
                            className="w-12 h-12 rounded-[5px] object-cover border border-slate-200 dark:border-zinc-700 shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-[5px] bg-slate-100 dark:bg-zinc-800 flex items-center justify-center shrink-0">
                            <Package className="w-5 h-5 text-slate-400" />
                          </div>
                        )}

                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-1.5">
                            <h3 className="text-[12.5px] font-bold text-slate-900 dark:text-zinc-100 line-clamp-1">
                              {prod.title}
                            </h3>
                            <span
                              className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-[4px] shrink-0 tabular-nums ${
                                prod.totalStock <= 0
                                  ? "bg-rose-50 text-rose-700 border border-rose-200"
                                  : prod.totalStock <= 10
                                  ? "bg-amber-50 text-amber-700 border border-amber-200"
                                  : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              }`}
                            >
                              {prod.totalStock <= 0 ? "Out" : `${prod.totalStock} stock`}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2 mt-0.5">
                            <p className="text-[10.5px] font-mono text-slate-400 truncate">
                              {prod.styleId}
                            </p>
                            <span className="text-[12.5px] font-bold text-indigo-600 dark:text-indigo-400 tabular-nums shrink-0">
                              {prod.minPrice === prod.maxPrice
                                ? formatCurrency(prod.minPrice)
                                : `${formatCurrency(prod.minPrice)}–${formatCurrency(prod.maxPrice)}`}
                            </span>
                          </div>
                          {(prod.category || prod.subCategory) && (
                            <p className="text-[10px] text-slate-500 mt-0.5 truncate">
                              {[prod.category, prod.subCategory].filter(Boolean).join(" • ")}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Color Selector Chips */}
                      {prod.colorGroups.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {prod.colorGroups.map((cg: any) => {
                            const isSelected = cg.name === activeColorGroup?.name;
                            return (
                              <button
                                key={cg.name}
                                type="button"
                                onClick={() =>
                                  setSelectedColorByProduct((prev) => ({
                                    ...prev,
                                    [prod._id]: cg.name,
                                  }))
                                }
                                className={`inline-flex items-center gap-1 px-2 py-0.5 !rounded-[4px] text-[10.5px] font-medium border transition-colors ${
                                  isSelected
                                    ? "bg-indigo-50 border-indigo-400 text-indigo-700 dark:bg-indigo-950/40 dark:border-indigo-600 dark:text-indigo-300"
                                    : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 dark:bg-zinc-800 dark:border-zinc-700 dark:text-zinc-300"
                                }`}
                              >
                                {cg.hex && (
                                  <span
                                    className="w-2.5 h-2.5 rounded-full border border-slate-300 shrink-0"
                                    style={{ backgroundColor: cg.hex }}
                                  />
                                )}
                                <span>{cg.name}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {/* One-Click Size Pills */}
                      <div className="pt-2 border-t border-slate-100 dark:border-zinc-800">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {(activeColorGroup?.sizes || []).map((v: any) => {
                            const inCartItem = cart.find((c) => c.key === v.key);
                            const outOfStock = v.stock <= 0;
                            return (
                              <button
                                key={v.key}
                                type="button"
                                disabled={outOfStock}
                                onClick={() => addToCart(v)}
                                title={`${v.color} / ${v.size} — ${formatCurrency(
                                  v.unitPrice
                                )} (${v.stock} left)`}
                                className={`inline-flex items-center gap-1 px-2 py-1 !rounded-[5px] border text-[11px] font-semibold transition-colors ${
                                  outOfStock
                                    ? "opacity-45 bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed line-through"
                                    : inCartItem
                                    ? "bg-indigo-600 border-indigo-600 text-white"
                                    : "bg-slate-50/80 border-slate-200 text-slate-700 hover:border-indigo-500 hover:bg-indigo-50/50 hover:text-indigo-700 dark:bg-zinc-800 dark:border-zinc-700 dark:text-zinc-200"
                                }`}
                              >
                                <span>{v.size}</span>
                                <span
                                  className={`text-[9.5px] font-mono ${
                                    inCartItem ? "text-indigo-100" : "text-slate-400"
                                  }`}
                                >
                                  ({v.stock})
                                </span>
                                {inCartItem && (
                                  <span className="ml-0.5 px-1 rounded bg-white/20 text-[9.5px] font-bold">
                                    ×{inCartItem.quantity}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Pagination Bar */}
            {filteredProducts.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-zinc-800 text-xs">
                <span className="text-[11.5px] text-slate-500">
                  Showing{" "}
                  <strong className="text-slate-800 dark:text-zinc-200">
                    {(safeCatalogPage - 1) * PRODUCTS_PER_PAGE + 1}
                  </strong>
                  –
                  <strong className="text-slate-800 dark:text-zinc-200">
                    {Math.min(
                      safeCatalogPage * PRODUCTS_PER_PAGE,
                      filteredProducts.length
                    )}
                  </strong>{" "}
                  of{" "}
                  <strong className="text-slate-800 dark:text-zinc-200">
                    {filteredProducts.length}
                  </strong>{" "}
                  products
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={safeCatalogPage <= 1}
                    onClick={() => setCatalogPage((p) => Math.max(1, p - 1))}
                    className="h-8 px-2.5 !rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 disabled:opacity-45 inline-flex items-center gap-1 text-[11.5px] font-semibold text-slate-700 dark:text-zinc-200"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    Prev
                  </button>

                  {Array.from({ length: totalCatalogPages }, (_, i) => i + 1).map(
                    (pageNum) => (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => setCatalogPage(pageNum)}
                        className={`w-8 h-8 !rounded-[5px] border text-[11.5px] font-semibold transition-colors ${
                          pageNum === safeCatalogPage
                            ? "bg-indigo-600 border-indigo-600 text-white"
                            : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50 dark:bg-zinc-900 dark:border-zinc-700 dark:text-zinc-200"
                        }`}
                      >
                        {pageNum}
                      </button>
                    )
                  )}

                  <button
                    type="button"
                    disabled={safeCatalogPage >= totalCatalogPages}
                    onClick={() =>
                      setCatalogPage((p) => Math.min(totalCatalogPages, p + 1))
                    }
                    className="h-8 px-2.5 !rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 disabled:opacity-45 inline-flex items-center gap-1 text-[11.5px] font-semibold text-slate-700 dark:text-zinc-200"
                  >
                    Next
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right: POS Checkout & Billing */}
          <form
            onSubmit={handleCompleteSale}
            className="xl:col-span-5 bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[10px] p-4 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-4 h-4 text-indigo-600" />
                <h2 className="text-[14px] font-bold text-slate-900 dark:text-zinc-50">
                  Order &amp; Billing Details
                </h2>
              </div>
              <AdminBadge variant="neutral">{cart.length} items</AdminBadge>
            </div>

            {/* Channel & Order Type */}
            <div className="grid grid-cols-2 gap-3">
              <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                  Sales Channel
                </label>
                <select
                  value={salesChannel}
                  onChange={(e) => setSalesChannel(e.target.value as "offline" | "online")}
                  className="w-full h-10 px-2.5 text-xs font-semibold text-slate-800 dark:text-zinc-100 !bg-transparent !border-0 !ring-0 !rounded-none focus:!outline-none"
                >
                  <option value="offline">Offline / POS Counter</option>
                  <option value="online">Online Order</option>
                </select>
              </div>
              <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                  Order Type
                </label>
                <select
                  value={orderType}
                  onChange={(e) => setOrderType(e.target.value as "retail" | "bulk")}
                  className="w-full h-10 px-2.5 text-xs font-semibold text-slate-800 dark:text-zinc-100 !bg-transparent !border-0 !ring-0 !rounded-none focus:!outline-none"
                >
                  <option value="retail">Retail Sale</option>
                  <option value="bulk">Wholesale / Bulk</option>
                </select>
              </div>
            </div>

            {/* Wholesale Customer Selector or Walk-In */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2 relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                  Link Wholesale Account (Optional)
                </label>
                <select
                  value={selectedCustomerId}
                  onChange={(e) => handleCustomerSelect(e.target.value)}
                  className="w-full h-10 px-2.5 text-xs text-slate-800 dark:text-zinc-100 !bg-transparent !border-0 !ring-0 !rounded-none focus:!outline-none"
                >
                  <option value="">Walk-In / Direct Customer</option>
                  {initialCustomers.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.businessName || c.name} ({c.email})
                    </option>
                  ))}
                </select>
              </div>

              <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                  Customer Name *
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  required
                  className="w-full h-10 px-2.5 text-xs text-slate-800 dark:text-zinc-100 !bg-transparent !border-0 !ring-0 focus:!outline-none"
                />
              </div>
              <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                  Phone
                </label>
                <input
                  type="text"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+880..."
                  className="w-full h-10 px-2.5 text-xs text-slate-800 dark:text-zinc-100 !bg-transparent !border-0 !ring-0 focus:!outline-none"
                />
              </div>
            </div>

            {/* Cart Items */}
            <div className="border border-[#E8EAEF] dark:border-zinc-800 rounded-[10px] divide-y divide-slate-100 dark:divide-zinc-800 max-h-56 overflow-y-auto bg-slate-50/30 dark:bg-zinc-950/30">
              {cart.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  Click any product variant on the left to add to cart.
                </div>
              ) : (
                cart.map((item) => (
                  <div key={item.key} className="p-2.5 flex items-center gap-2.5 text-xs">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.title}
                        className="w-8 h-8 rounded-[5px] object-cover border border-slate-200 shrink-0"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-[5px] bg-slate-100 flex items-center justify-center shrink-0">
                        <Package className="w-3.5 h-3.5 text-slate-400" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-slate-900 dark:text-zinc-100 truncate">
                        {item.title}
                      </p>
                      <p className="text-[10.5px] text-slate-500">
                        {item.color} / {item.size} (Max {item.stock})
                      </p>
                    </div>
                    <input
                      type="number"
                      min={1}
                      max={item.stock}
                      value={item.quantity}
                      onChange={(e) =>
                        updateCartItem(item.key, "quantity", parseInt(e.target.value) || 1)
                      }
                      className="w-14 h-8 px-1.5 border border-slate-200 !rounded-[5px] text-center font-semibold bg-white"
                    />
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={item.unitPrice}
                      onChange={(e) =>
                        updateCartItem(item.key, "unitPrice", parseFloat(e.target.value) || 0)
                      }
                      className="w-16 h-8 px-1.5 border border-slate-200 !rounded-[5px] text-center bg-white"
                      title="Custom unit price"
                    />
                    <button
                      type="button"
                      onClick={() => setCart((prev) => prev.filter((i) => i.key !== item.key))}
                      className="p-1.5 text-slate-400 hover:text-rose-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Totals, Discounts, Taxes & Payment */}
            <div className="grid grid-cols-3 gap-2.5 text-xs">
              <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                <div className="absolute -top-2 left-2 right-2 flex items-center justify-between pointer-events-none">
                  <span className="bg-white dark:bg-zinc-900 px-1 text-[10.5px] font-semibold text-slate-500">
                    Discount
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setDiscountMode((m) => (m === "direct" ? "percentage" : "direct"))
                    }
                    className="pointer-events-auto bg-white dark:bg-zinc-900 px-1 text-[10px] font-bold text-indigo-600 hover:underline"
                  >
                    {discountMode === "direct" ? "$ Direct" : "% Pct"}
                  </button>
                </div>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={discountInput}
                  onChange={(e) => setDiscountInput(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full h-10 px-2.5 !bg-transparent !border-0 !ring-0 text-xs focus:!outline-none"
                />
              </div>
              <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[10.5px] font-semibold !text-slate-500">
                  Tax ($)
                </label>
                <input
                  type="number"
                  min={0}
                  value={taxAmount}
                  onChange={(e) => setTaxAmount(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full h-10 px-2.5 !bg-transparent !border-0 !ring-0 text-xs focus:!outline-none"
                />
              </div>
              <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[10.5px] font-semibold !text-slate-500">
                  Shipping ($)
                </label>
                <input
                  type="number"
                  min={0}
                  value={shippingFee}
                  onChange={(e) => setShippingFee(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full h-10 px-2.5 !bg-transparent !border-0 !ring-0 text-xs focus:!outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full h-10 px-2.5 text-xs text-slate-800 dark:text-zinc-100 !bg-transparent !border-0 !ring-0 !rounded-none focus:!outline-none"
                >
                  <option value="cash">Cash</option>
                  <option value="card">Card / POS Terminal</option>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="bkash">bKash</option>
                  <option value="nagad">Nagad</option>
                  <option value="stripe">Stripe</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                  Paid Now (Blank = Full)
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={paidAmount}
                  onChange={(e) => setPaidAmount(e.target.value)}
                  placeholder={String(grandTotal)}
                  className="w-full h-10 px-2.5 text-xs text-slate-800 dark:text-zinc-100 !bg-transparent !border-0 !ring-0 focus:!outline-none"
                />
              </div>
            </div>

            <div className="p-3.5 rounded-[10px] bg-slate-50/70 dark:bg-zinc-800/40 border border-[#E8EAEF] dark:border-zinc-700 space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-500">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between font-bold text-slate-900 dark:text-zinc-100 text-sm">
                <span>Grand Total</span>
                <span className="tabular-nums">{formatCurrency(grandTotal)}</span>
              </div>
              {dueBalance > 0 && (
                <div className="flex justify-between text-rose-600 font-semibold">
                  <span>Remaining Due Balance</span>
                  <span className="tabular-nums">{formatCurrency(dueBalance)}</span>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting || cart.length === 0}
              className="w-full h-10 !rounded-[5px] bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Processing Sale...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Complete Sale &amp; Sync Stock</span>
                </>
              )}
            </button>
          </form>
        </div>
      ) : (
        /* Sales History Tab */
        <div className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[10px] p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-zinc-800">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder="Search order #, invoice, customer..."
                  className="w-full h-9 pl-9 pr-3 text-xs border border-slate-200 !rounded-[5px] focus:outline-none focus:border-blue-600"
                />
              </div>
              <div className="w-full sm:w-40">
                <ModernSelect
                  value={channelFilter}
                  onChange={(val) => setChannelFilter(val as any)}
                  ariaLabel="Filter by sales channel"
                  triggerClassName="h-9 !rounded-[5px]"
                  options={[
                    { value: "all", label: "All Channels" },
                    { value: "online", label: "Online Only" },
                    { value: "offline", label: "Offline / POS Only" },
                  ]}
                />
              </div>
              <div className="w-full sm:w-44">
                <ModernSelect
                  value={statusFilter}
                  onChange={setStatusFilter}
                  ariaLabel="Filter by payment status"
                  triggerClassName="h-9 !rounded-[5px]"
                  options={[
                    { value: "all", label: "All Payment Status" },
                    { value: "paid", label: "Paid" },
                    { value: "partial", label: "Partial" },
                    { value: "pending", label: "Unpaid / Pending" },
                    { value: "refunded", label: "Refunded" },
                  ]}
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  exportToExcel(
                    filteredOrders.map((o) => ({
                      OrderNumber: o.orderNumber,
                      Invoice: o.invoiceNumber,
                      Channel: o.salesChannel || "online",
                      Type: o.orderType,
                      Customer: o.customerName,
                      PaymentMethod: o.paymentMethod,
                      PaymentStatus: o.paymentStatus,
                      Total: o.totalPrice,
                      Paid: o.advancePaid ?? o.totalPrice,
                      Due: o.dueBalance ?? 0,
                      Date: formatDate(o.createdAt),
                    })),
                    "sales-history"
                  )
                }
                className="inline-flex items-center gap-1.5 h-9 px-3 !rounded-[5px] border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Download className="w-3.5 h-3.5" /> Excel
              </button>
              <button
                type="button"
                onClick={() =>
                  exportToCSV(
                    filteredOrders.map((o) => ({
                      OrderNumber: o.orderNumber,
                      Channel: o.salesChannel || "online",
                      Customer: o.customerName,
                      PaymentStatus: o.paymentStatus,
                      Total: o.totalPrice,
                    })),
                    "sales-history"
                  )
                }
                className="inline-flex items-center gap-1.5 h-9 px-3 !rounded-[5px] border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Download className="w-3.5 h-3.5" /> CSV
              </button>
            </div>
          </div>

          <div className="overflow-x-auto border border-[#E8EAEF] dark:border-zinc-800 rounded-[10px]">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="bg-slate-50/80 dark:bg-zinc-950/60 border-b border-slate-200 dark:border-zinc-800 text-slate-500 uppercase font-bold tracking-wider text-[10.5px]">
                  <th className="py-3 px-4">Order / Invoice</th>
                  <th className="py-3 px-4 text-center">Channel</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4 text-center">Payment Method</th>
                  <th className="py-3 px-4 text-center">Payment Status</th>
                  <th className="py-3 px-4 text-center">Total</th>
                  <th className="py-3 px-4 text-center">Due</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                {filteredOrders.map((o) => (
                  <tr
                    key={o._id}
                    className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/40 transition-colors"
                  >
                    <td className="py-3.5 px-4 font-mono">
                      <Link
                        href={`/admin/orders/${o._id}`}
                        className="font-bold text-[12.5px] text-indigo-600 dark:text-indigo-400 hover:underline block"
                      >
                        #{o.orderNumber}
                      </Link>
                      <div className="text-[11px] text-slate-400 mt-0.5">{o.invoiceNumber}</div>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <AdminBadge variant={o.salesChannel === "offline" ? "indigo" : "info"}>
                        {(o.salesChannel || "online").toUpperCase()}
                      </AdminBadge>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-[12.5px] text-slate-900 dark:text-zinc-100">
                        {o.customerName}
                      </div>
                      <div className="text-[11px] text-slate-400">{formatDate(o.createdAt)}</div>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="text-[12px] font-medium text-slate-700 dark:text-zinc-200">
                        {formatMethodLabel(o.paymentMethod)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <AdminBadge
                        variant={
                          o.paymentStatus === "paid"
                            ? "success"
                            : o.paymentStatus === "partial"
                            ? "warning"
                            : o.paymentStatus === "refunded"
                            ? "danger"
                            : "neutral"
                        }
                        dot
                      >
                        {String(o.paymentStatus).toUpperCase()}
                      </AdminBadge>
                    </td>
                    <td className="py-3.5 px-4 text-center font-bold text-[13px] tabular-nums">
                      {formatCurrency(o.totalPrice)}
                    </td>
                    <td
                      className={`py-3.5 px-4 text-center tabular-nums ${
                        (o.dueBalance || 0) > 0
                          ? "font-semibold text-rose-600"
                          : "font-medium text-slate-400"
                      }`}
                    >
                      {formatCurrency(o.dueBalance || 0)}
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-1.5">
                      <button
                        type="button"
                        onClick={() => printReceipt(o)}
                        title="Print Receipt"
                        aria-label="Print Receipt"
                        className="inline-flex items-center justify-center w-8 h-8 !rounded-[5px] border border-slate-200 hover:bg-slate-50 text-slate-600 transition-colors"
                      >
                        <Printer className="w-3.5 h-3.5" />
                      </button>
                      {o.orderStatus !== "cancelled" && !o.isReturned && (
                        <button
                          type="button"
                          onClick={() => handleReturnOrder(o._id, o.orderNumber)}
                          title="Process Return / Refund"
                          aria-label="Process Return"
                          className="inline-flex items-center justify-center w-8 h-8 !rounded-[5px] border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 transition-colors"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
