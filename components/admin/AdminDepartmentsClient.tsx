"use client";

import { useState } from "react";
import { IDepartment } from "@/models/Department";
import {
  AdminCard,
  AdminButton,
  AdminIconButton,
  AdminBadge,
  AdminField,
  AdminModal,
} from "./ui/AdminUI";
import ConfirmDialog from "./ui/ConfirmDialog";
import {
  Plus,
  Edit,
  Trash2,
  Eye,
  EyeOff,
  Upload,
  Loader2,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";

export default function AdminDepartmentsClient({
  initialDepartments,
}: {
  initialDepartments: IDepartment[];
}) {
  const [departments, setDepartments] = useState<IDepartment[]>(initialDepartments);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<IDepartment | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<IDepartment | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [form, setForm] = useState({
    name: "",
    slug: "",
    href: "",
    eyebrow: "Collection",
    image: "",
    subCategoriesText: "",
    order: 1,
    isActive: true,
  });

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: "",
      slug: "",
      href: "",
      eyebrow: "Collection",
      image: "",
      subCategoriesText: "",
      order: departments.length + 1,
      isActive: true,
    });
    setModalOpen(true);
  };

  const openEdit = (d: IDepartment) => {
    setEditing(d);
    setForm({
      name: d.name,
      slug: d.slug,
      href: d.href || `/${d.slug}`,
      eyebrow: d.eyebrow || "Collection",
      image: d.image,
      subCategoriesText: (d.subCategories || []).join(", "),
      order: d.order || 0,
      isActive: d.isActive !== false,
    });
    setModalOpen(true);
  };

  const handleImageUpload = async (file: File) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error || "Upload failed");
      setForm((p) => ({ ...p, image: data.url }));
      toast.success("Department image uploaded");
    } catch (err: any) {
      toast.error(err.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.image.trim()) {
      toast.error("Department name and cover image are required");
      return;
    }

    const subCategories = form.subCategoriesText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      name: form.name.trim(),
      slug:
        form.slug.trim() ||
        form.name.toLowerCase().trim().replace(/[^a-z0-9-]+/g, "-"),
      href: form.href.trim() || `/${form.slug.trim() || form.name.toLowerCase().trim()}`,
      eyebrow: form.eyebrow.trim() || "Collection",
      image: form.image.trim(),
      subCategories,
      order: Number(form.order) || 0,
      isActive: form.isActive,
    };

    setSaving(true);
    try {
      const url = editing ? `/api/departments/${editing._id}` : "/api/departments";
      const method = editing ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save department");

      if (editing) {
        setDepartments((prev) =>
          prev
            .map((d) => (d._id === editing._id ? data.department : d))
            .sort((a, b) => a.order - b.order)
        );
        toast.success("Department updated");
      } else {
        setDepartments((prev) =>
          [...prev, data.department].sort((a, b) => a.order - b.order)
        );
        toast.success("Department created");
      }
      setModalOpen(false);
    } catch (err: any) {
      toast.error(err.message || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (d: IDepartment) => {
    const nextActive = !d.isActive;
    try {
      const res = await fetch(`/api/departments/${d._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: nextActive }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");
      setDepartments((prev) =>
        prev.map((x) => (x._id === d._id ? data.department : x))
      );
      toast.success(nextActive ? "Department visible" : "Department hidden");
    } catch (err: any) {
      toast.error(err.message || "Failed to update");
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/departments/${deleteTarget._id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete department");
      setDepartments((prev) => prev.filter((d) => d._id !== deleteTarget._id));
      toast.success("Department deleted");
      setDeleteTarget(null);
    } catch (err: any) {
      toast.error(err.message || "Delete failed");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <AdminCard padding="sm" className="flex items-center justify-between gap-3">
        <p className="text-xs text-slate-500">
          {departments.filter((d) => d.isActive).length} active of{" "}
          {departments.length} departments shown on the homepage.
        </p>
        <AdminButton variant="primary" onClick={openCreate}>
          <Plus className="w-3.5 h-3.5" /> Add Department
        </AdminButton>
      </AdminCard>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {departments.map((d) => (
          <AdminCard key={d._id} padding="none" className="overflow-hidden flex flex-col">
            <div className="relative aspect-[4/3] bg-slate-100 dark:bg-zinc-800 overflow-hidden">
              <img
                src={d.image}
                alt={d.name}
                className="w-full h-full object-cover"
              />
              <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                <AdminBadge variant={d.isActive ? "success" : "neutral"} dot>
                  {d.isActive ? "Active" : "Hidden"}
                </AdminBadge>
              </div>
              <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded bg-black/70 text-white text-[10px] font-medium">
                Order #{d.order}
              </span>
            </div>

            <div className="p-4 flex-1 flex flex-col justify-between gap-3">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-indigo-600 font-semibold">
                  {d.eyebrow || "Collection"}
                </p>
                <h3 className="text-base font-semibold text-slate-900 dark:text-zinc-100">
                  {d.name}
                </h3>
                {d.subCategories?.length > 0 && (
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                    {d.subCategories.join(" • ")}
                  </p>
                )}
                <p className="text-[11px] text-slate-400 mt-2 inline-flex items-center gap-1">
                  <ExternalLink className="w-3 h-3" /> {d.href || `/${d.slug}`}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-end gap-1.5">
                <AdminIconButton
                  title={d.isActive ? "Hide Department" : "Show Department"}
                  tone={d.isActive ? "success" : "neutral"}
                  onClick={() => handleToggleActive(d)}
                >
                  {d.isActive ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                </AdminIconButton>
                <AdminIconButton
                  title="Edit Department"
                  tone="primary"
                  onClick={() => openEdit(d)}
                >
                  <Edit className="w-3.5 h-3.5" />
                </AdminIconButton>
                <AdminIconButton
                  title="Delete Department"
                  tone="danger"
                  onClick={() => setDeleteTarget(d)}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </AdminIconButton>
              </div>
            </div>
          </AdminCard>
        ))}
      </div>

      <AdminModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Department: ${editing.name}` : "Add Department"}
        subtitle="Configure department card imagery, subcategories, and link."
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSave} className="space-y-4 pt-1">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            {/* Left Fields */}
            <div className="md:col-span-7 space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                  <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                    Department Name *
                  </label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Men"
                    required
                    className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] font-medium text-slate-800 dark:text-zinc-100 focus:!outline-none"
                  />
                </div>

                <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                  <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                    Eyebrow Label
                  </label>
                  <input
                    type="text"
                    value={form.eyebrow}
                    onChange={(e) => setForm({ ...form, eyebrow: e.target.value })}
                    placeholder="Collection"
                    className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                  <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                    Slug
                  </label>
                  <input
                    type="text"
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                    placeholder="men"
                    className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] font-mono text-slate-800 dark:text-zinc-100 focus:!outline-none"
                  />
                </div>

                <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                  <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                    Target Link
                  </label>
                  <input
                    type="text"
                    value={form.href}
                    onChange={(e) => setForm({ ...form, href: e.target.value })}
                    placeholder="/men"
                    className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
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
                      setForm({ ...form, order: parseInt(e.target.value) || 0 })
                    }
                    className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors p-2.5">
                  <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                    Subcategories (comma-separated)
                  </label>
                  <textarea
                    rows={3}
                    value={form.subCategoriesText}
                    onChange={(e) =>
                      setForm({ ...form, subCategoriesText: e.target.value })
                    }
                    placeholder="Shirts, T-Shirts & Polos, Pants & Chinos, Jeans"
                    className="w-full pt-1 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none resize-none"
                  />
                </div>
                <p className="text-[11px] text-slate-400">
                  Displayed under the department title &amp; synced to Mega Menu.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setForm({ ...form, isActive: !form.isActive })}
                className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-[5px] border border-[#E8EAEF] dark:border-zinc-800 bg-[#FAFBFD] dark:bg-zinc-950/50 hover:border-indigo-200 transition-colors text-left"
              >
                <div>
                  <p className="text-xs font-semibold text-slate-800 dark:text-zinc-200">
                    Active on Homepage
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Show this department card on the storefront homepage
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

            {/* Right Cover Image */}
            <div className="md:col-span-5 space-y-3">
              <div className="flex items-center gap-2">
                <div className="relative flex-1 rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                  <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                    Cover Image URL *
                  </label>
                  <input
                    type="text"
                    value={form.image}
                    onChange={(e) => setForm({ ...form, image: e.target.value })}
                    placeholder="https://... or upload"
                    required
                    className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
                  />
                </div>
                <label className="h-11 px-3 rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer text-xs font-semibold text-slate-700 dark:text-zinc-200 shrink-0">
                  {uploading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  <span>Upload</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleImageUpload(f);
                    }}
                  />
                </label>
              </div>

              <div className="rounded-[5px] overflow-hidden border border-[#E8EAEF] dark:border-zinc-800 bg-[#FAFBFD] dark:bg-zinc-950/50 h-64 flex items-center justify-center">
                {form.image ? (
                  <img
                    src={form.image}
                    alt="Department Preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-xs text-slate-400">Cover image preview</span>
                )}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#E8EAEF] dark:border-zinc-800">
            <AdminButton
              type="button"
              variant="secondary"
              className="!rounded-[5px]"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </AdminButton>
            <AdminButton
              type="submit"
              variant="primary"
              className="!rounded-[5px]"
              loading={saving}
            >
              {editing ? "Save Changes" : "Create Department"}
            </AdminButton>
          </div>
        </form>
      </AdminModal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Department"
        description={`Are you sure you want to delete "${deleteTarget?.name}"?`}
        confirmLabel="Delete Department"
      />
    </div>
  );
}
