"use client";

import { useState, useMemo } from "react";
import { IProductType } from "@/models/ProductType";
import { ModernSelect } from "@/components/ui/ModernSelect";
import { AdminButton, AdminIconButton } from "./ui/AdminUI";
import {
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  Search,
  Tags,
  Loader2,
  X,
  Wand2,
} from "lucide-react";
import { toast } from "sonner";

interface DepartmentOption {
  _id?: string;
  name: string;
  slug: string;
}

interface AdminProductTypesClientProps {
  initialProductTypes: IProductType[];
  departments: DepartmentOption[];
}

export default function AdminProductTypesClient({
  initialProductTypes,
  departments,
}: AdminProductTypesClientProps) {
  const [types, setTypes] = useState<IProductType[]>(initialProductTypes);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "name-asc" | "name-desc" | "order-asc">("newest");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    slug: "",
    category: "all",
    description: "",
    isActive: true,
    order: 0,
  });

  const departmentOptions = useMemo(
    () => [
      { value: "all", label: "All Departments" },
      ...departments.map((d) => ({ value: d.slug, label: d.name })),
    ],
    [departments]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = types.filter((t) => {
      if (categoryFilter !== "all" && t.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.slug.toLowerCase().includes(q) ||
        (t.description || "").toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) => {
      if (sortBy === "oldest") {
        return new Date((a as any).createdAt || 0).getTime() - new Date((b as any).createdAt || 0).getTime();
      }
      if (sortBy === "name-asc") return a.name.localeCompare(b.name);
      if (sortBy === "name-desc") return b.name.localeCompare(a.name);
      if (sortBy === "order-asc") return (a.order || 0) - (b.order || 0);
      return new Date((b as any).createdAt || 0).getTime() - new Date((a as any).createdAt || 0).getTime();
    });
  }, [types, search, categoryFilter, sortBy]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm({
      name: "",
      slug: "",
      category: "all",
      description: "",
      isActive: true,
      order: types.length + 1,
    });
    setModalOpen(true);
  };

  const openEditModal = (t: IProductType) => {
    setEditingId(t._id);
    setForm({
      name: t.name,
      slug: t.slug,
      category: t.category || "all",
      description: t.description || "",
      isActive: t.isActive !== false,
      order: t.order || 0,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error("Product type name is required");
      return;
    }
    setSaving(true);
    try {
      const url = editingId ? `/api/product-types/${editingId}` : "/api/product-types";
      const method = editingId ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save product type");

      if (editingId) {
        setTypes((prev) =>
          prev.map((item) => (item._id === editingId ? data.productType : item))
        );
        toast.success("Product type updated");
      } else {
        setTypes((prev) => [...prev, data.productType]);
        toast.success("Product type created");
      }
      setModalOpen(false);
    } catch (err: any) {
      toast.error(err.message || "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (t: IProductType) => {
    try {
      const res = await fetch(`/api/product-types/${t._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !t.isActive }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update");
      setTypes((prev) =>
        prev.map((item) => (item._id === t._id ? data.productType : item))
      );
      toast.success(data.productType.isActive ? "Enabled" : "Disabled");
    } catch (err: any) {
      toast.error(err.message || "Update failed");
    }
  };

  const handleDelete = async (t: IProductType) => {
    if (!confirm(`Delete product type "${t.name}"?`)) return;
    try {
      const res = await fetch(`/api/product-types/${t._id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Delete failed");
      }
      setTypes((prev) => prev.filter((item) => item._id !== t._id));
      toast.success("Product type deleted");
    } catch (err: any) {
      toast.error(err.message || "Delete failed");
    }
  };

  const activeCount = types.filter((t) => t.isActive !== false).length;

  return (
    <div className="space-y-3">
      {/* Toolbar */}
      <div className="bg-white dark:bg-zinc-900 rounded-[10px] border border-[#E8EAEF] dark:border-zinc-800 p-3.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[260px]">
          <div className="relative flex-1 min-w-[200px] max-w-xs !rounded-full border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search product types..."
              className="w-full h-9 pl-9 pr-4 !bg-transparent !border-0 !ring-0 text-xs text-slate-800 dark:text-zinc-100 focus:!outline-none"
            />
          </div>
          <div className="w-auto shrink-0">
            <ModernSelect
              value={categoryFilter}
              onChange={setCategoryFilter}
              ariaLabel="Filter by Department"
              triggerClassName="h-9 !rounded-full px-4 border-slate-200 text-xs"
              options={departmentOptions}
            />
          </div>
          <div className="w-auto shrink-0">
            <ModernSelect
              value={sortBy}
              onChange={(val) => setSortBy(val as any)}
              ariaLabel="Sort Product Types"
              triggerClassName="h-9 !rounded-full px-4 border-slate-200 text-xs"
              options={[
                { value: "newest", label: "Sort: Newest (Desc)" },
                { value: "oldest", label: "Sort: Oldest (Asc)" },
                { value: "name-asc", label: "Name: A–Z" },
                { value: "name-desc", label: "Name: Z–A" },
                { value: "order-asc", label: "Order: Low to High" },
              ]}
            />
          </div>
          <span className="h-9 inline-flex items-center px-3.5 !rounded-full bg-[#FAFBFD] dark:bg-zinc-800 border border-[#E8EAEF] dark:border-zinc-700 text-[11px] font-semibold text-slate-600 dark:text-zinc-300 whitespace-nowrap shrink-0">
            {activeCount} Active / {types.length} Total
          </span>
        </div>

        <AdminButton
          variant="primary"
          size="sm"
          className="!rounded-full h-9 px-4 shrink-0"
          onClick={openCreateModal}
        >
          <Plus className="w-3.5 h-3.5" /> Add Product Type
        </AdminButton>
      </div>

      {/* Compact Flat Cards Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-zinc-900 rounded-[5px] border border-[#E8EAEF] dark:border-zinc-800 p-8 text-center">
          <Tags className="w-7 h-7 text-slate-300 mx-auto mb-1.5" />
          <p className="text-xs font-medium text-slate-600 dark:text-zinc-300">
            No product types found
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2">
          {filtered.map((t, index) => (
            <div
              key={t._id}
              className={`bg-white dark:bg-zinc-900 rounded-[5px] border border-[#E8EAEF] dark:border-zinc-800 px-2.5 py-2 flex items-center justify-between gap-2 transition hover:border-indigo-200 dark:hover:border-zinc-700 ${
                t.isActive === false ? "opacity-60" : ""
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-6 h-6 rounded-[4px] bg-[#FAFBFD] dark:bg-zinc-800 border border-[#E8EAEF] dark:border-zinc-700 text-[10px] font-bold text-slate-500 dark:text-zinc-300 flex items-center justify-center shrink-0">
                  {t.order || index + 1}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1 flex-wrap">
                    <h3 className="text-[12px] font-semibold text-slate-900 dark:text-white truncate leading-tight">
                      {t.name}
                    </h3>
                    <span className="px-1 py-0.5 rounded-[4px] bg-indigo-50/80 text-indigo-700 border border-indigo-200/80 text-[8.5px] font-semibold uppercase leading-none">
                      {t.category === "all" ? "All" : t.category}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-1 py-0.5 rounded-[4px] text-[8.5px] font-semibold border leading-none ${
                        t.isActive !== false
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-slate-100 text-slate-500 border-slate-200"
                      }`}
                    >
                      <span
                        className={`w-1 h-1 rounded-full ${
                          t.isActive !== false ? "bg-emerald-500" : "bg-slate-400"
                        }`}
                      />
                      {t.isActive !== false ? "Active" : "Hidden"}
                    </span>
                  </div>
                  <p className="text-[10.5px] font-mono text-slate-400 truncate mt-0.5 leading-tight">
                    /{t.slug}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-0.5 shrink-0">
                <AdminIconButton
                  title={t.isActive !== false ? "Disable" : "Enable"}
                  className="!rounded-[4px] !h-6 !w-6"
                  tone={t.isActive !== false ? "success" : "neutral"}
                  onClick={() => toggleActive(t)}
                >
                  {t.isActive !== false ? (
                    <Eye className="w-3 h-3" />
                  ) : (
                    <EyeOff className="w-3 h-3" />
                  )}
                </AdminIconButton>
                <AdminIconButton
                  title="Edit"
                  className="!rounded-[4px] !h-6 !w-6"
                  tone="primary"
                  onClick={() => openEditModal(t)}
                >
                  <Pencil className="w-3 h-3" />
                </AdminIconButton>
                <AdminIconButton
                  title="Delete"
                  className="!rounded-[4px] !h-6 !w-6"
                  tone="danger"
                  onClick={() => handleDelete(t)}
                >
                  <Trash2 className="w-3 h-3" />
                </AdminIconButton>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Flat Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-[5px] border border-[#E8EAEF] dark:border-zinc-800 w-full max-w-xl overflow-hidden">
            {/* Modal Header */}
            <div className="px-5 py-3.5 border-b border-[#E8EAEF] dark:border-zinc-800 bg-[#FAFBFD] dark:bg-zinc-950/60 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-[5px] bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200/80 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                  <Tags className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-[15px] font-semibold text-slate-900 dark:text-white leading-tight">
                    {editingId ? "Edit Product Type" : "Create Product Type"}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                    Used in Product Add/Edit &amp; Header Mega Menu builder.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="p-5 space-y-4">
                {/* Live Card Preview */}
                <div className="p-3 rounded-[5px] border border-dashed border-slate-200 dark:border-zinc-700 bg-[#FAFBFD] dark:bg-zinc-950/40 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-7 h-7 rounded-[5px] bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-700 text-[11px] font-bold text-slate-500 flex items-center justify-center shrink-0">
                      {form.order || 1}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[13px] font-semibold text-slate-900 dark:text-white truncate">
                          {form.name.trim() || "New Product Type"}
                        </span>
                        <span className="px-1.5 py-0.5 rounded-[5px] bg-indigo-50 text-indigo-700 border border-indigo-200/80 text-[9px] font-semibold uppercase leading-none">
                          {form.category === "all" ? "All Depts" : form.category}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[5px] text-[9px] font-semibold border leading-none ${
                            form.isActive
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-slate-100 text-slate-500 border-slate-200"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              form.isActive ? "bg-emerald-500" : "bg-slate-400"
                            }`}
                          />
                          {form.isActive ? "Active" : "Hidden"}
                        </span>
                      </div>
                      <p className="text-[11px] font-mono text-slate-400 truncate mt-0.5">
                        /
                        {form.slug.trim() ||
                          (form.name.trim()
                            ? form.name
                                .toLowerCase()
                                .trim()
                                .replace(/[^a-z0-9]+/g, "-")
                                .replace(/^-|-$/g, "")
                            : "auto-slug")}
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 shrink-0">
                    Live Preview
                  </span>
                </div>

                {/* Outlined Form Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                    <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                      Type Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                      placeholder="e.g. Polo Shirts, Denim"
                      className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] font-medium text-slate-800 dark:text-zinc-100 focus:!outline-none"
                    />
                  </div>

                  <div className="relative flex items-center rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                    <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                      Slug (Auto if empty)
                    </label>
                    <input
                      type="text"
                      value={form.slug}
                      onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
                      placeholder="polo-shirts"
                      className="w-full h-11 pl-3 pr-10 !bg-transparent !border-0 !ring-0 text-[13px] font-mono text-slate-800 dark:text-zinc-100 focus:!outline-none"
                    />
                    <button
                      type="button"
                      disabled={!form.name.trim()}
                      onClick={() => {
                        const generated = form.name
                          .toLowerCase()
                          .trim()
                          .replace(/[^a-z0-9]+/g, "-")
                          .replace(/^-|-$/g, "");
                        setForm((p) => ({ ...p, slug: generated }));
                      }}
                      title="Generate slug from Type Name"
                      aria-label="Generate slug from Type Name"
                      className="mr-1.5 inline-flex h-7 w-7 items-center justify-center rounded-[4px] border border-slate-200 bg-slate-50 text-indigo-600 hover:bg-indigo-50 hover:border-indigo-200 disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-800 dark:text-indigo-400 transition-colors shrink-0"
                    >
                      <Wand2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="relative w-full">
                    <label className="absolute -top-2 left-2.5 z-10 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                      Department Scope
                    </label>
                    <ModernSelect
                      value={form.category}
                      onChange={(val) => setForm((p) => ({ ...p, category: val }))}
                      ariaLabel="Department Scope"
                      className="w-full"
                      triggerClassName="w-full h-11 !rounded-[5px] border-slate-200 dark:border-zinc-700 !bg-white dark:!bg-zinc-900 text-[13px]"
                      options={departmentOptions}
                    />
                  </div>

                  <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                    <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                      Sort Order
                    </label>
                    <input
                      type="number"
                      value={form.order}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, order: parseInt(e.target.value) || 0 }))
                      }
                      className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
                    />
                  </div>
                </div>

                <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                  <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                    Description (Optional)
                  </label>
                  <input
                    type="text"
                    value={form.description}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, description: e.target.value }))
                    }
                    placeholder="Short note for admin reference"
                    className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
                  />
                </div>

                {/* Flat Switch Card */}
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, isActive: !p.isActive }))}
                  className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-[5px] border border-[#E8EAEF] dark:border-zinc-800 bg-[#FAFBFD] dark:bg-zinc-950/50 hover:border-indigo-200 transition-colors text-left"
                >
                  <div>
                    <p className="text-xs font-semibold text-slate-800 dark:text-zinc-200">
                      Active Status
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Show in Product Add/Edit &amp; Mega Menu selector
                    </p>
                  </div>
                  <span
                    className={`w-9 h-5 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${
                      form.isActive ? "bg-indigo-600 justify-end" : "bg-slate-300 dark:bg-zinc-700 justify-start"
                    }`}
                  >
                    <span className="w-4 h-4 rounded-full bg-white block" />
                  </span>
                </button>
              </div>

              {/* Modal Footer */}
              <div className="px-5 py-3 border-t border-[#E8EAEF] dark:border-zinc-800 bg-[#FAFBFD] dark:bg-zinc-950/60 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="h-9 px-4 !rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <AdminButton
                  type="submit"
                  variant="primary"
                  disabled={saving}
                  className="!rounded-[5px] h-9 px-4"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {editingId ? "Update Type" : "Create Type"}
                </AdminButton>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
