"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Pencil,
  ExternalLink,
  Copy,
  Trash2,
  CheckCircle2,
  EyeOff,
  LayoutList,
  LayoutGrid,
  ShoppingBag,
  Check,
  Search,
  Package,
} from "lucide-react";
import { toast } from "sonner";
import { formatCurrency } from "@/lib/utils";
import { AdminBadge, AdminModal } from "./ui/AdminUI";
import ConfirmDialog from "./ui/ConfirmDialog";
import { ModernSelect } from "@/components/ui/ModernSelect";

interface AdminProductsClientProps {
  initialProducts: any[];
  productTypes: string[];
  selectedSubCategory?: string;
  selectedCategory?: string;
  selectedSort?: string;
  searchQuery?: string;
  totalProducts: number;
}

function ProductThumb({
  src,
  alt,
  sizeClass,
  sizes,
  onClick,
}: {
  src?: string;
  alt: string;
  sizeClass: string;
  sizes: string;
  onClick?: () => void;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`${sizeClass} rounded-[4px] bg-slate-100 dark:bg-zinc-800 border border-[#E8EAEF] dark:border-zinc-700 flex items-center justify-center text-slate-400 shrink-0`}
        aria-label={alt}
      >
        <Package className="w-4 h-4" />
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={(e) => {
        if (!onClick) return;
        e.stopPropagation();
        onClick();
      }}
      title={onClick ? `Preview ${alt}` : alt}
      className={`relative ${sizeClass} rounded-[4px] bg-slate-100 dark:bg-zinc-800 overflow-hidden border border-[#E8EAEF] dark:border-zinc-700 shrink-0 ${
        onClick ? "cursor-zoom-in hover:border-indigo-400 transition-colors" : "cursor-default"
      }`}
    >
      <Image
        src={src}
        alt={alt}
        fill
        className="object-cover"
        sizes={sizes}
        onError={() => setFailed(true)}
      />
    </button>
  );
}

function FlatCheckbox({
  checked,
  onChange,
  ariaLabel,
}: {
  checked: boolean;
  onChange: () => void;
  ariaLabel: string;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={(e) => {
        e.stopPropagation();
        onChange();
      }}
      className={`w-5 h-5 rounded-[6px] border-[1.5px] inline-flex items-center justify-center transition-colors shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
        checked
          ? "bg-indigo-600 border-indigo-600 text-white"
          : "bg-slate-50/80 dark:bg-zinc-900 border-slate-300 dark:border-zinc-600 hover:border-indigo-500 hover:bg-indigo-50/40"
      }`}
    >
      {checked && <Check className="w-3.5 h-3.5 stroke-[2.75]" />}
    </button>
  );
}

function getCategoryTagClass(category?: string): string {
  const key = (category || "").toLowerCase();
  if (key === "men") {
    return "bg-sky-50 text-sky-700 border-sky-200/80 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/60";
  }
  if (key === "women") {
    return "bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/60";
  }
  if (key === "kids") {
    return "bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60";
  }
  if (key === "teen") {
    return "bg-violet-50 text-violet-700 border-violet-200/80 dark:bg-violet-950/40 dark:text-violet-300 dark:border-violet-800/60";
  }
  if (key === "sports") {
    return "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60";
  }
  return "bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800/60";
}

function ColorDots({ colors }: { colors?: any[] }) {
  const list = Array.isArray(colors) ? colors : [];
  if (list.length === 0) {
    return <span className="text-[12px] text-[#6B7280]">—</span>;
  }
  const visible = list.slice(0, 3);
  const extra = list.length - visible.length;
  return (
    <div className="inline-flex items-center gap-1.5">
      {visible.map((c, idx) => (
        <span
          key={idx}
          title={c.name || c.hex}
          className="w-4 h-4 rounded-full shadow-[inset_0_0_0_1px_rgba(0,0,0,0.14)] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.18)] shrink-0"
          style={{ backgroundColor: c.hex || "#cbd5e1" }}
        />
      ))}
      {extra > 0 && (
        <span className="h-5 px-1.5 rounded-full bg-slate-100 dark:bg-zinc-800 text-[11px] font-semibold text-[#374151] dark:text-zinc-300 inline-flex items-center tabular-nums">
          +{extra}
        </span>
      )}
    </div>
  );
}

export default function AdminProductsClient({
  initialProducts,
  productTypes,
  selectedSubCategory = "",
  selectedCategory = "",
  selectedSort = "newest",
  searchQuery = "",
  totalProducts,
}: AdminProductsClientProps) {
  const router = useRouter();
  const [products, setProducts] = useState<any[]>(initialProducts);
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");
  const [searchText, setSearchText] = useState(searchQuery);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<{ ids: string[]; label: string } | null>(
    null
  );
  const [isDeleting, setIsDeleting] = useState(false);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
  const [previewImage, setPreviewImage] = useState<{
    src: string;
    title: string;
    subtitle?: string;
  } | null>(null);

  useEffect(() => {
    setProducts(initialProducts);
    setSelectedIds([]);
  }, [initialProducts]);

  useEffect(() => {
    setSearchText(searchQuery);
  }, [searchQuery]);

  const navigateWithFilters = (overrides: {
    search?: string;
    category?: string;
    subCategory?: string;
    sort?: string;
  }) => {
    const params = new URLSearchParams();
    const nextSearch = overrides.search !== undefined ? overrides.search : searchText;
    const nextCat =
      overrides.category !== undefined ? overrides.category : selectedCategory;
    const nextSub =
      overrides.subCategory !== undefined ? overrides.subCategory : selectedSubCategory;
    const nextSort =
      overrides.sort !== undefined ? overrides.sort : selectedSort;

    if (nextSearch.trim()) params.set("search", nextSearch.trim());
    if (nextCat && nextCat !== "all") params.set("category", nextCat);
    if (nextSub && nextSub !== "all") params.set("subCategory", nextSub);
    if (nextSort && nextSort !== "newest") params.set("sort", nextSort);
    const qs = params.toString();
    router.push(qs ? `/admin/products?${qs}` : "/admin/products");
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const allSelected = products.length > 0 && selectedIds.length === products.length;
  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(products.map((p) => p._id));
    }
  };

  const handleDuplicate = async (product: any) => {
    setDuplicatingId(product._id);
    try {
      const { _id, slug, createdAt, updatedAt, ...rest } = product;
      void _id;
      void slug;
      void createdAt;
      void updatedAt;
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...rest,
          title: `${product.title} (Copy)`,
          isActive: false,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Duplicate failed");
      toast.success("Product duplicated as draft");
      setProducts((prev) => [data, ...prev]);
      router.refresh();
    } catch (err: any) {
      toast.error(err.message || "Failed to duplicate product");
    } finally {
      setDuplicatingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await Promise.all(
        deleteTarget.ids.map((id) =>
          fetch(`/api/products/${id}`, { method: "DELETE" })
        )
      );
      setProducts((prev) => prev.filter((p) => !deleteTarget.ids.includes(p._id)));
      setSelectedIds((prev) => prev.filter((id) => !deleteTarget.ids.includes(id)));
      toast.success(`Deleted ${deleteTarget.ids.length} product(s)`);
      setDeleteTarget(null);
      router.refresh();
    } catch (err: any) {
      toast.error(err.message || "Delete failed");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleBulkStatus = async (isActive: boolean) => {
    if (selectedIds.length === 0) return;
    try {
      await Promise.all(
        selectedIds.map((id) =>
          fetch(`/api/products/${id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ isActive }),
          })
        )
      );
      setProducts((prev) =>
        prev.map((p) => (selectedIds.includes(p._id) ? { ...p, isActive } : p))
      );
      toast.success(
        `Updated ${selectedIds.length} product(s) to ${isActive ? "Active" : "Draft"}`
      );
      setSelectedIds([]);
    } catch (err: any) {
      toast.error(err.message || "Bulk update failed");
    }
  };

  const half = Math.ceil(products.length / 2);
  const leftTableProducts = products.slice(0, half);
  const rightTableProducts = products.slice(half);

  const renderSplitTable = (rows: any[]) => (
    <div className="rounded-[4px] border border-[#E8EAEF] dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="sticky top-0 z-10 bg-[#F9FAFB] dark:bg-zinc-950 border-b border-[#E8EAEF] dark:border-zinc-800">
            <tr className="text-[10.5px] uppercase text-[#6B7280] dark:text-zinc-400 font-semibold tracking-wider">
              <th className="py-2.5 px-2.5 w-9"></th>
              <th className="py-2.5 px-2.5">Product</th>
              <th className="py-2.5 px-2">Colors</th>
              <th className="py-2.5 px-2">Price</th>
              <th className="py-2.5 px-2">Status</th>
              <th className="py-2.5 px-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8EAEF] dark:divide-zinc-800 bg-white dark:bg-zinc-900">
            {rows.map((p: any) => {
              const isSelected = selectedIds.includes(p._id);
              return (
                <tr
                  key={p._id}
                  className={`transition-colors ${
                    isSelected
                      ? "bg-indigo-50/40 dark:bg-indigo-950/20"
                      : "hover:bg-[#F9FAFB] dark:hover:bg-zinc-800/40"
                  }`}
                >
                  <td className="py-3 px-2.5 text-center">
                    <FlatCheckbox
                      checked={isSelected}
                      onChange={() => toggleSelect(p._id)}
                      ariaLabel={`Select ${p.title}`}
                    />
                  </td>
                  <td className="py-3 px-2.5">
                    <div className="flex items-center gap-2.5">
                      <ProductThumb
                        src={p.images?.[0]}
                        alt={p.title}
                        sizeClass="w-10 h-10"
                        sizes="40px"
                        onClick={
                          p.images?.[0]
                            ? () =>
                                setPreviewImage({
                                  src: p.images[0],
                                  title: p.title,
                                  subtitle: p.styleId || p.slug,
                                })
                            : undefined
                        }
                      />
                      <div className="min-w-0">
                        <Link
                          href={`/admin/products/${p._id}`}
                          className="font-semibold text-[12.5px] text-[#111827] dark:text-zinc-100 hover:text-indigo-600 transition-colors block truncate max-w-[200px]"
                          title={p.title}
                        >
                          {p.title}
                        </Link>
                        <span
                          className={`mt-1 inline-flex items-center px-2 py-0.5 rounded-full border text-[10.5px] font-semibold capitalize whitespace-nowrap ${getCategoryTagClass(
                            p.category
                          )}`}
                        >
                          {p.category} • {p.subCategory}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-2">
                    <ColorDots colors={p.colors} />
                  </td>
                  <td className="py-3 px-2 font-semibold text-[12.5px] text-[#111827] dark:text-zinc-100 tabular-nums whitespace-nowrap">
                    {formatCurrency(p.discountPrice || p.price || p.basePrice || 0)}
                    {p.discountPrice && p.discountPrice < p.price && (
                      <span className="block text-[10.5px] font-normal text-[#6B7280] line-through tabular-nums">
                        {formatCurrency(p.price)}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-2">
                    <AdminBadge dot variant={p.isActive === false ? "neutral" : "success"}>
                      {p.isActive === false ? "Draft" : "Active"}
                    </AdminBadge>
                  </td>
                  <td className="py-3 px-2.5 text-right">
                    <div className="inline-flex items-center gap-0.5">
                      <Link
                        href={`/admin/products/${p._id}`}
                        className="w-7 h-7 inline-flex items-center justify-center rounded-[4px] text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                        title="Edit Product"
                        aria-label="Edit Product"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleDuplicate(p)}
                        disabled={duplicatingId === p._id}
                        title="Duplicate Product"
                        aria-label="Duplicate Product"
                        className="w-7 h-7 inline-flex items-center justify-center rounded-[4px] text-[#6B7280] hover:text-[#111827] hover:bg-slate-100 dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-zinc-800 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <Link
                        href={`/products/${p.slug}`}
                        target="_blank"
                        className="w-7 h-7 inline-flex items-center justify-center rounded-[4px] text-[#6B7280] hover:text-[#111827] hover:bg-slate-100 dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-zinc-800 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                        title="View Live"
                        aria-label="View Live"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget({ ids: [p._id], label: p.title })}
                        title="Delete Product"
                        aria-label="Delete Product"
                        className="w-7 h-7 inline-flex items-center justify-center rounded-[4px] text-[#6B7280] hover:text-rose-600 hover:bg-rose-50 dark:text-zinc-400 dark:hover:text-rose-400 dark:hover:bg-rose-950/40 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <>
      {/* Unified Flat Toolbar */}
      <div className="px-4 py-3 bg-white dark:bg-zinc-900 border-b border-[#E8EAEF] dark:border-zinc-800 flex flex-wrap justify-between items-center gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
          <div className="flex items-center gap-2 shrink-0">
            <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#111827] dark:text-zinc-100">
              <ShoppingBag className="w-4 h-4 text-indigo-600" />
              Products Found:
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 font-semibold text-[12px] tabular-nums">
              {totalProducts.toLocaleString()}
            </span>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              navigateWithFilters({ search: searchText });
            }}
            className="relative flex-1 max-w-md min-w-[260px]"
          >
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B7280] pointer-events-none" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search title, SKU, or brand..."
              className="w-full h-9 pl-9 pr-4 !rounded-full bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-700 text-[13px] text-[#111827] dark:text-zinc-100 placeholder:text-[#6B7280] focus:border-indigo-500 focus:outline-none transition-colors"
            />
          </form>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Select All Control */}
          <button
            type="button"
            onClick={toggleSelectAll}
            className="inline-flex items-center gap-2 h-9 px-3.5 !rounded-full border border-[#E8EAEF] dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-[#F9FAFB] dark:hover:bg-zinc-800 text-[12px] font-semibold text-[#374151] dark:text-zinc-200 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <span
              className={`w-4 h-4 rounded-full border-[1.5px] inline-flex items-center justify-center transition-colors ${
                allSelected
                  ? "bg-indigo-600 border-indigo-600 text-white"
                  : "bg-slate-50/80 dark:bg-zinc-900 border-slate-300 dark:border-zinc-600"
              }`}
            >
              {allSelected && <Check className="w-3 h-3 stroke-[2.75]" />}
            </span>
            <span>Select All</span>
          </button>

          {/* Department Dropdown */}
          <div className="w-auto shrink-0">
            <ModernSelect
              value={selectedCategory ? selectedCategory.toLowerCase() : "all"}
              onChange={(val: string) => navigateWithFilters({ category: val })}
              ariaLabel="Filter by department"
              align="right"
              triggerClassName="h-9 !rounded-full px-4"
              options={[
                { value: "all", label: "All Departments" },
                { value: "men", label: "Men" },
                { value: "women", label: "Women" },
                { value: "kids", label: "Kids" },
                { value: "teen", label: "Teen" },
                { value: "sports", label: "Sports" },
              ]}
            />
          </div>

          {/* Product Type Dropdown */}
          <div className="w-auto shrink-0">
            <ModernSelect
              value={selectedSubCategory || "all"}
              onChange={(val: string) => navigateWithFilters({ subCategory: val })}
              ariaLabel="Filter by product type"
              align="right"
              triggerClassName="h-9 !rounded-full px-4"
              options={[
                { value: "all", label: "All Product Types" },
                ...productTypes.map((t) => ({ value: t, label: t })),
              ]}
            />
          </div>

          {/* Sort By Dropdown */}
          <div className="w-auto shrink-0">
            <ModernSelect
              value={selectedSort || "newest"}
              onChange={(val: string) => navigateWithFilters({ sort: val })}
              ariaLabel="Sort products"
              align="right"
              triggerClassName="h-9 !rounded-full px-4"
              options={[
                { value: "newest", label: "Sort: Newest (Desc)" },
                { value: "oldest", label: "Sort: Oldest (Asc)" },
                { value: "price-desc", label: "Price: High to Low" },
                { value: "price-asc", label: "Price: Low to High" },
                { value: "title-asc", label: "Title: A–Z" },
              ]}
            />
          </div>

          {/* Segmented Grid / Table View Toggle */}
          <div className="inline-flex items-center h-9 !rounded-full border border-[#E8EAEF] dark:border-zinc-700 bg-slate-100 dark:bg-zinc-800 p-1">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              title="Grid View"
              aria-label="Grid View"
              className={`w-7 h-7 inline-flex items-center justify-center !rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                viewMode === "grid"
                  ? "bg-white dark:bg-zinc-900 text-indigo-600 border border-[#E8EAEF] dark:border-zinc-700"
                  : "text-[#6B7280] hover:text-[#111827] dark:text-zinc-400"
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              title="List View"
              aria-label="List View"
              className={`w-7 h-7 inline-flex items-center justify-center !rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                viewMode === "table"
                  ? "bg-white dark:bg-zinc-900 text-indigo-600 border border-[#E8EAEF] dark:border-zinc-700"
                  : "text-[#6B7280] hover:text-[#111827] dark:text-zinc-400"
              }`}
            >
              <LayoutList className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Bulk Actions Bar */}
      {selectedIds.length > 0 && (
        <div className="px-4 py-2.5 bg-indigo-50/70 dark:bg-indigo-950/40 border-b border-indigo-200/80 dark:border-indigo-800/50 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-indigo-900 dark:text-indigo-200 tabular-nums">
            {selectedIds.length} product(s) selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleBulkStatus(true)}
              className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-[4px] bg-[#E8F7EE] hover:bg-emerald-100 text-[#15803D] border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <CheckCircle2 className="w-3.5 h-3.5" /> Set Active
            </button>
            <button
              type="button"
              onClick={() => handleBulkStatus(false)}
              className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-[4px] bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <EyeOff className="w-3.5 h-3.5" /> Set Draft
            </button>
            <button
              type="button"
              onClick={() =>
                setDeleteTarget({
                  ids: selectedIds,
                  label: `${selectedIds.length} selected products`,
                })
              }
              className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-[4px] bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete Selected
            </button>
          </div>
        </div>
      )}

      {products.length === 0 ? (
        <div className="p-12 text-center text-[13px] text-[#6B7280]">
          No products found matching your filters.
        </div>
      ) : viewMode === "table" ? (
        <div className="p-4 grid grid-cols-1 xl:grid-cols-2 gap-4 items-start bg-[#F7F8FA]/60 dark:bg-zinc-950/30">
          {renderSplitTable(leftTableProducts)}
          {rightTableProducts.length > 0 && renderSplitTable(rightTableProducts)}
        </div>
      ) : (
        /* Modern Flat Grid View Cards */
        <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 bg-[#F7F8FA]/60 dark:bg-zinc-950/30">
          {products.map((p: any) => {
            const isSelected = selectedIds.includes(p._id);
            const rawStyleChip = p.styleId || p.slug || "";
            return (
              <div
                key={p._id}
                onClick={() => toggleSelect(p._id)}
                className={`rounded-xl border p-4 flex flex-col justify-between space-y-3.5 cursor-pointer transition-colors select-none ${
                  isSelected
                    ? "border-indigo-600 bg-indigo-50/40 dark:bg-indigo-950/25"
                    : "border-[#E8EAEF] dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-slate-300 dark:hover:border-zinc-700"
                }`}
              >
                {/* Header Row: 40px Thumbnail + Title & Category + Checkbox */}
                <div className="flex items-start justify-between gap-2.5 pb-3 border-b border-[#E8EAEF] dark:border-zinc-800">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ProductThumb
                      src={p.images?.[0]}
                      alt={p.title}
                      sizeClass="w-10 h-10"
                      sizes="40px"
                      onClick={
                        p.images?.[0]
                          ? () =>
                              setPreviewImage({
                                src: p.images[0],
                                title: p.title,
                                subtitle: p.styleId || p.slug,
                              })
                          : undefined
                      }
                    />
                    <div className="min-w-0">
                      <Link
                        href={`/admin/products/${p._id}`}
                        onClick={(e) => e.stopPropagation()}
                        title={p.title}
                        className="text-[13px] font-semibold text-[#111827] dark:text-zinc-100 hover:text-indigo-600 truncate block leading-snug"
                      >
                        {p.title}
                      </Link>
                      <span
                        className={`mt-1 inline-flex items-center px-2 py-0.5 rounded-full border text-[10.5px] font-semibold capitalize whitespace-nowrap ${getCategoryTagClass(
                          p.category
                        )}`}
                      >
                        {p.category} • {p.subCategory}
                      </span>
                    </div>
                  </div>
                  <div className="pt-0.5 shrink-0">
                    <FlatCheckbox
                      checked={isSelected}
                      onChange={() => toggleSelect(p._id)}
                      ariaLabel={`Select ${p.title}`}
                    />
                  </div>
                </div>

                {/* Label / Value Rows */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[12px] font-medium text-[#6B7280] shrink-0">
                      Price
                    </span>
                    <div className="text-right tabular-nums">
                      <span className="text-[13px] font-semibold text-[#111827] dark:text-zinc-50">
                        {formatCurrency(p.discountPrice || p.price || p.basePrice || 0)}
                      </span>
                      {p.discountPrice && p.discountPrice < p.price && (
                        <span className="ml-1.5 text-[11px] text-[#6B7280] line-through">
                          {formatCurrency(p.price)}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[12px] font-medium text-[#6B7280] shrink-0">
                      Status
                    </span>
                    <AdminBadge dot variant={p.isActive === false ? "neutral" : "success"}>
                      {p.isActive === false ? "Draft" : "Active"}
                    </AdminBadge>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[12px] font-medium text-[#6B7280] shrink-0">
                      Colors
                    </span>
                    <ColorDots colors={p.colors} />
                  </div>
                </div>

                {/* Hairline Footer: Centered Flat Ghost Actions */}
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="pt-3 border-t border-[#E8EAEF] dark:border-zinc-800 flex items-center justify-center gap-1"
                >
                  <div className="inline-flex items-center gap-1">
                    <Link
                      href={`/admin/products/${p._id}`}
                      className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                      title="Edit"
                      aria-label="Edit"
                    >
                      <Pencil className="w-4 h-4" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDuplicate(p)}
                      disabled={duplicatingId === p._id}
                      className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#6B7280] hover:text-[#111827] hover:bg-slate-100 dark:text-zinc-400 dark:hover:bg-zinc-800 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                      title="Duplicate"
                      aria-label="Duplicate"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <Link
                      href={`/products/${p.slug}`}
                      target="_blank"
                      className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#6B7280] hover:text-[#111827] hover:bg-slate-100 dark:text-zinc-400 dark:hover:bg-zinc-800 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                      title="View Live"
                      aria-label="View Live"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ ids: [p._id], label: p.title })}
                      className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#6B7280] hover:text-rose-600 hover:bg-rose-50 dark:text-zinc-400 dark:hover:bg-rose-950/40 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                      title="Delete"
                      aria-label="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => !isDeleting && setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={isDeleting}
        title="Delete Product(s)?"
        description={`Are you sure you want to permanently remove "${deleteTarget?.label}"? This action cannot be undone.`}
        confirmLabel="Delete Permanently"
      />

      {/* Large Product Image Preview Modal */}
      <AdminModal
        open={Boolean(previewImage)}
        onClose={() => setPreviewImage(null)}
        title={previewImage?.title || "Product Image"}
        subtitle={previewImage?.subtitle}
        maxWidth="max-w-xl"
      >
        {previewImage && (
          <div className="relative w-full aspect-square max-h-[70vh] rounded-[4px] overflow-hidden bg-slate-100 dark:bg-zinc-950 border border-[#E8EAEF] dark:border-zinc-800">
            <Image
              src={previewImage.src}
              alt={previewImage.title}
              fill
              className="object-contain"
              sizes="600px"
            />
          </div>
        )}
      </AdminModal>
    </>
  );
}
