"use client";

import { useState } from "react";
import { IBanner } from "@/types";
import {
  AdminBadge,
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
  Image as ImageIcon,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";

export default function AdminBannersClient({
  initialBanners,
}: {
  initialBanners: IBanner[];
}) {
  const [banners, setBanners] = useState<IBanner[]>(initialBanners);
  const [filterPos, setFilterPos] = useState<"all" | "hero" | "mid" | "sidebar">("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState<IBanner | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<IBanner | null>(null);
  const [deleting, setDeleting] = useState(false);

  const DEFAULT_WHOLESALE_FEATURES = [
    { title: "Low MOQ:", text: "Minimum runs starting from 20 pieces per style." },
    { title: "Tier Discounts:", text: "Up to 45% off retail sticker prices." },
    { title: "Flexible Payment:", text: "40% advance deposit with balance on dispatch." },
    { title: "Matrix Ordering:", text: "Instant batch size/color matrix support." },
  ];

  const DEFAULT_RFQ_STATS = [
    { label: "Quote Turnaround:", value: "Under 24 Hours" },
    { label: "Quote Validity:", value: "14 Business Days" },
    { label: "Custom Labeling:", value: "From 100 pcs" },
  ];

  const [form, setForm] = useState({
    title: "",
    subtitle: "",
    badgeText: "",
    promoCode: "",
    ctaLabel: "",
    secondaryCtaLabel: "",
    secondaryCtaLink: "",
    features: DEFAULT_WHOLESALE_FEATURES,
    rfqTitle: "",
    rfqDescription: "",
    rfqStats: DEFAULT_RFQ_STATS,
    rfqCtaLabel: "",
    rfqCtaLink: "",
    image: "",
    link: "/shop",
    position: "hero" as "hero" | "mid" | "sidebar",
    order: 0,
    isActive: true,
  });

  const openCreate = (presetPosition?: "hero" | "mid" | "sidebar") => {
    const pos = presetPosition || (filterPos !== "all" ? filterPos : "hero");
    setEditingBanner(null);
    if (pos === "mid") {
      setForm({
        title: "Mid-Season Signature Offer",
        subtitle: "Apply code {code} at checkout to enjoy 15% off qualifying orders.",
        badgeText: "Seasonal Promotion",
        promoCode: "LUXE15",
        ctaLabel: "Shop Now",
        secondaryCtaLabel: "Track Order",
        secondaryCtaLink: "/order-tracking",
        features: DEFAULT_WHOLESALE_FEATURES,
        rfqTitle: "",
        rfqDescription: "",
        rfqStats: DEFAULT_RFQ_STATS,
        rfqCtaLabel: "",
        rfqCtaLink: "",
        image: "",
        link: "/shop",
        position: "mid",
        order: banners.length + 1,
        isActive: true,
      });
    } else if (pos === "sidebar") {
      setForm({
        title: "Power Your Store With Direct Factory Volume",
        subtitle:
          "Whether you run a boutique, retail chain, or online apparel label, CHINA ORIGIN provides factory-direct sourcing, custom labeling, pre-pack size assortments, and tiered wholesale pricing.",
        badgeText: "China-Origin Direct Wholesale",
        promoCode: "",
        ctaLabel: "Open Bulk Matrix",
        secondaryCtaLabel: "Register Wholesale Account",
        secondaryCtaLink: "/wholesale/register",
        features: DEFAULT_WHOLESALE_FEATURES,
        rfqTitle: "Request a Commercial Quotation",
        rfqDescription:
          "Submit your target quantities, sizes, and delivery schedule. Our wholesale desk issues formal PDF quotations within 24 hours.",
        rfqStats: DEFAULT_RFQ_STATS,
        rfqCtaLabel: "Request Custom RFQ",
        rfqCtaLink: "/bulk-order#rfq-form",
        image: "",
        link: "/bulk-order",
        position: "sidebar",
        order: banners.length + 1,
        isActive: true,
      });
    } else {
      setForm({
        title: "",
        subtitle: "",
        badgeText: "",
        promoCode: "",
        ctaLabel: "",
        secondaryCtaLabel: "",
        secondaryCtaLink: "",
        features: DEFAULT_WHOLESALE_FEATURES,
        rfqTitle: "",
        rfqDescription: "",
        rfqStats: DEFAULT_RFQ_STATS,
        rfqCtaLabel: "",
        rfqCtaLink: "",
        image: "",
        link: "/shop",
        position: pos,
        order: banners.length + 1,
        isActive: true,
      });
    }
    setModalOpen(true);
  };

  const openEdit = (b: IBanner) => {
    setEditingBanner(b);
    setForm({
      title: b.title || "",
      subtitle: b.subtitle || "",
      badgeText: b.badgeText || "",
      promoCode: b.promoCode || "",
      ctaLabel: b.ctaLabel || "",
      secondaryCtaLabel: b.secondaryCtaLabel || "",
      secondaryCtaLink: b.secondaryCtaLink || "",
      features:
        Array.isArray(b.features) && b.features.length > 0
          ? b.features
          : DEFAULT_WHOLESALE_FEATURES,
      rfqTitle: b.rfqTitle || "",
      rfqDescription: b.rfqDescription || "",
      rfqStats:
        Array.isArray(b.rfqStats) && b.rfqStats.length > 0
          ? b.rfqStats
          : DEFAULT_RFQ_STATS,
      rfqCtaLabel: b.rfqCtaLabel || "",
      rfqCtaLink: b.rfqCtaLink || "",
      image: b.image || "",
      link: b.link || "/shop",
      position: b.position || "hero",
      order: b.order || 0,
      isActive: b.isActive !== false,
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
      toast.success("Banner image uploaded");
    } catch (err: any) {
      toast.error(err.message || "Failed to upload image");
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const imageOptional = form.position === "mid" || form.position === "sidebar";
    if (!form.title.trim() || !form.link.trim() || (!form.image.trim() && !imageOptional)) {
      toast.error(
        imageOptional
          ? "Title and primary target link are required"
          : "Title, image, and target link are required"
      );
      return;
    }

    setSaving(true);
    try {
      const url = editingBanner ? `/api/banners/${editingBanner._id}` : "/api/banners";
      const method = editingBanner ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save banner");

      if (editingBanner) {
        setBanners((prev) =>
          prev.map((b) => (b._id === editingBanner._id ? data.banner : b))
        );
        toast.success("Banner updated");
      } else {
        setBanners((prev) => [data.banner, ...prev]);
        toast.success("Banner created");
      }
      setModalOpen(false);
    } catch (err: any) {
      toast.error(err.message || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (b: IBanner) => {
    const nextActive = !b.isActive;
    try {
      const res = await fetch(`/api/banners/${b._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: nextActive }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");
      setBanners((prev) => prev.map((x) => (x._id === b._id ? data.banner : x)));
      toast.success(nextActive ? "Banner activated" : "Banner hidden");
    } catch (err: any) {
      toast.error(err.message || "Failed to update banner");
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/banners/${deleteTarget._id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete banner");
      setBanners((prev) => prev.filter((b) => b._id !== deleteTarget._id));
      toast.success("Banner deleted");
      setDeleteTarget(null);
    } catch (err: any) {
      toast.error(err.message || "Delete failed");
    } finally {
      setDeleting(false);
    }
  };

  const filtered =
    filterPos === "all"
      ? banners
      : banners.filter((b) => b.position === filterPos);

  return (
    <div className="space-y-3">
      {/* Toolbar */}
      <div className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[5px] p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: "all", label: `All (${banners.length})` },
            { id: "hero", label: `Hero (${banners.filter((b) => b.position === "hero").length})` },
            { id: "mid", label: `Mid Promo (${banners.filter((b) => b.position === "mid").length})` },
            { id: "sidebar", label: `Wholesale / B2B (${banners.filter((b) => b.position === "sidebar").length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterPos(tab.id as any)}
              className={`h-8 px-3 !rounded-[5px] text-xs font-semibold border transition-colors ${
                filterPos === tab.id
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : "bg-slate-50 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 border-slate-200 dark:border-zinc-700 hover:bg-slate-100"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => openCreate()}
          className="inline-flex items-center gap-1.5 h-8 px-3.5 !rounded-[5px] bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors shrink-0"
        >
          <Plus className="w-3.5 h-3.5" /> Add Banner
        </button>
      </div>

      {/* Banners Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[5px] p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-[5px] bg-slate-100 dark:bg-zinc-800 flex items-center justify-center mx-auto text-slate-400">
            <ImageIcon className="w-6 h-6" />
          </div>
          <p className="text-sm font-semibold text-slate-800 dark:text-zinc-200">
            No banners configured yet
          </p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Create Hero or Mid-Page promotional banners to display dynamically on the storefront homepage.
          </p>
          <button
            type="button"
            onClick={() => openCreate()}
            className="inline-flex items-center gap-1.5 h-9 px-4 !rounded-[5px] bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> Create First Banner
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filtered.map((b) => (
            <div
              key={b._id}
              className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[5px] overflow-hidden flex flex-col hover:border-slate-300 dark:hover:border-zinc-700 transition-colors"
            >
              {/* Flat Top Header Strip */}
              <div className="px-3 py-2 bg-slate-50/70 dark:bg-zinc-950/50 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <AdminBadge variant="indigo" className="!rounded-[4px]">
                    {b.position === "sidebar" ? "WHOLESALE / B2B" : b.position.toUpperCase()}
                  </AdminBadge>
                  <AdminBadge
                    variant={b.isActive ? "success" : "neutral"}
                    dot
                    className="!rounded-[4px]"
                  >
                    {b.isActive ? "Active" : "Hidden"}
                  </AdminBadge>
                </div>
                <span className="px-2 py-0.5 rounded-[4px] bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300 text-[10.5px] font-semibold tabular-nums">
                  Order #{b.order}
                </span>
              </div>

              {/* Uncropped Image Preview or Mid Promo Gradient */}
              {b.image ? (
                <div className="h-48 bg-slate-50/50 dark:bg-zinc-950/30 p-2.5 flex items-center justify-center border-b border-slate-100 dark:border-zinc-800">
                  <img
                    src={b.image}
                    alt={b.title}
                    className="w-full h-full object-contain rounded-[4px]"
                  />
                </div>
              ) : (
                <div className="h-48 bg-gradient-to-r from-zinc-950 via-zinc-900 to-amber-950 p-4 flex flex-col justify-center gap-1.5 border-b border-slate-100 dark:border-zinc-800 text-white">
                  {b.badgeText && (
                    <span className="text-[9px] uppercase tracking-widest text-amber-300 font-bold">
                      {b.badgeText}
                    </span>
                  )}
                  <p className="text-sm font-serif font-semibold line-clamp-2">{b.title}</p>
                  {b.promoCode && (
                    <span className="inline-block w-fit text-[10px] font-bold text-amber-300 bg-black/50 px-2 py-0.5 rounded border border-amber-500/30">
                      {b.promoCode}
                    </span>
                  )}
                </div>
              )}

              {/* Card Body & Compact Footer */}
              <div className="p-3 flex-1 flex flex-col justify-between gap-2.5">
                <div>
                  <h3 className="text-[13px] font-bold text-slate-900 dark:text-zinc-100 line-clamp-1">
                    {b.title}
                  </h3>
                  {b.subtitle && (
                    <p className="text-[11.5px] text-slate-500 dark:text-zinc-400 mt-0.5 line-clamp-2">
                      {b.subtitle}
                    </p>
                  )}
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400 inline-flex items-center gap-1 truncate">
                    <ExternalLink className="w-3 h-3 shrink-0" />
                    <span className="truncate">{b.link}</span>
                  </span>

                  <div className="inline-flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      title={b.isActive ? "Hide Banner" : "Activate Banner"}
                      aria-label={b.isActive ? "Hide Banner" : "Activate Banner"}
                      onClick={() => handleToggleActive(b)}
                      className={`w-7 h-7 inline-flex items-center justify-center !rounded-[4px] border transition-colors ${
                        b.isActive
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                          : "border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100"
                      }`}
                    >
                      {b.isActive ? (
                        <Eye className="w-3.5 h-3.5" />
                      ) : (
                        <EyeOff className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      title="Edit Banner"
                      aria-label="Edit Banner"
                      onClick={() => openEdit(b)}
                      className="w-7 h-7 inline-flex items-center justify-center !rounded-[4px] border border-indigo-200 bg-indigo-50/70 text-indigo-600 hover:bg-indigo-100 transition-colors"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Delete Banner"
                      aria-label="Delete Banner"
                      onClick={() => setDeleteTarget(b)}
                      className="w-7 h-7 inline-flex items-center justify-center !rounded-[4px] border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      <AdminModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingBanner ? "Edit Banner" : "Create New Banner"}
        subtitle="Configure banner imagery, copy, placement, and destination link."
        maxWidth={form.position === "sidebar" ? "max-w-6xl" : "max-w-4xl"}
      >
        <form onSubmit={handleSave} className="space-y-4 pt-1">
          {/* Live Mid-Promo Banner Preview */}
          {form.position === "mid" && (
            <div className="relative rounded-[5px] overflow-hidden bg-gradient-to-r from-zinc-950 via-zinc-900 to-amber-950 text-white p-4 border border-amber-900/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <span className="inline-block text-[9px] uppercase tracking-widest px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-bold">
                  {form.badgeText.trim() || "Seasonal Promotion"}
                </span>
                <h4 className="text-base font-serif font-medium text-white truncate">
                  {form.title.trim() || "Mid-Season Signature Offer"}
                </h4>
                <p className="text-[11px] text-zinc-300 line-clamp-2">
                  {form.subtitle.trim() || "Apply code {code} at checkout to enjoy 15% off."}
                  {form.promoCode.trim() && (
                    <span className="ml-1.5 font-semibold text-amber-300 bg-black/50 px-1.5 py-0.5 rounded border border-amber-500/30">
                      {form.promoCode.trim()}
                    </span>
                  )}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="px-3 py-1.5 rounded bg-amber-500 text-zinc-950 text-[10px] font-bold uppercase">
                  {form.ctaLabel.trim() || "Shop Now"}
                </span>
                {form.secondaryCtaLabel.trim() && (
                  <span className="px-3 py-1.5 rounded border border-zinc-600 text-zinc-200 text-[10px] font-bold uppercase">
                    {form.secondaryCtaLabel.trim()}
                  </span>
                )}
              </div>
            </div>
          )}

          {(form.position === "mid" || form.position === "sidebar") && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                  Badge Text
                </label>
                <input
                  type="text"
                  value={form.badgeText}
                  onChange={(e) => setForm({ ...form, badgeText: e.target.value })}
                  placeholder={
                    form.position === "sidebar"
                      ? "e.g. China-Origin Direct Wholesale"
                      : "e.g. Seasonal Promotion"
                  }
                  className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
                />
              </div>

              {form.position === "mid" ? (
                <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                  <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                    Promo Code Pill (Optional)
                  </label>
                  <input
                    type="text"
                    value={form.promoCode}
                    onChange={(e) => setForm({ ...form, promoCode: e.target.value })}
                    placeholder="e.g. LUXE15"
                    className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] font-semibold text-slate-800 dark:text-zinc-100 focus:!outline-none"
                  />
                </div>
              ) : (
                <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                  <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                    Primary Button Label
                  </label>
                  <input
                    type="text"
                    value={form.ctaLabel}
                    onChange={(e) => setForm({ ...form, ctaLabel: e.target.value })}
                    placeholder="Open Bulk Matrix"
                    className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
                  />
                </div>
              )}
            </div>
          )}

          <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
            <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
              Banner Headline *
            </label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder={
                form.position === "mid"
                  ? "e.g. Mid-Season Signature Offer"
                  : "e.g. Refined Everyday Wear. Factory-Direct Scale."
              }
              required
              className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
            />
          </div>

          <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors p-2.5">
            <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
              {form.position === "mid"
                ? "Offer Description (use {code} to place Promo Code pill)"
                : "Subtitle / Description"}
            </label>
            <textarea
              rows={2}
              value={form.subtitle}
              onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
              placeholder={
                form.position === "mid"
                  ? "Apply code {code} at checkout to enjoy 15% off qualifying orders."
                  : "Supporting promotional copy..."
              }
              className="w-full pt-1 !bg-transparent !border-0 !ring-0 text-[12.5px] text-slate-800 dark:text-zinc-100 focus:!outline-none resize-none"
            />
          </div>

          {(form.position === "mid" || form.position === "sidebar") && (
            <div
              className={`grid grid-cols-1 gap-3 ${
                form.position === "mid" ? "sm:grid-cols-3" : "sm:grid-cols-2"
              }`}
            >
              {form.position === "mid" && (
                <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                  <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                    Primary Button Label
                  </label>
                  <input
                    type="text"
                    value={form.ctaLabel}
                    onChange={(e) => setForm({ ...form, ctaLabel: e.target.value })}
                    placeholder="Shop Now"
                    className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
                  />
                </div>
              )}

              <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                  Secondary Button Label
                </label>
                <input
                  type="text"
                  value={form.secondaryCtaLabel}
                  onChange={(e) =>
                    setForm({ ...form, secondaryCtaLabel: e.target.value })
                  }
                  placeholder={
                    form.position === "sidebar"
                      ? "Register Wholesale Account"
                      : "Track Order (empty to hide)"
                  }
                  className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
                />
              </div>

              <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                  Secondary Button Link
                </label>
                <input
                  type="text"
                  value={form.secondaryCtaLink}
                  onChange={(e) =>
                    setForm({ ...form, secondaryCtaLink: e.target.value })
                  }
                  placeholder={
                    form.position === "sidebar" ? "/wholesale/register" : "/order-tracking"
                  }
                  className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
                />
              </div>
            </div>
          )}

          {form.position === "sidebar" && (
            <div className="p-3.5 rounded-[5px] bg-[#FAFBFD] dark:bg-zinc-950/60 border border-[#E8EAEF] dark:border-zinc-800 space-y-4">
              <div className="space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  4 Highlight Feature Bullets
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {form.features.map((feat, fi) => (
                    <div key={fi} className="grid grid-cols-5 gap-2">
                      <div className="col-span-2 relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600">
                        <label className="absolute -top-2 left-2 bg-white dark:bg-zinc-900 px-1 !text-[10px] font-semibold !text-slate-500">
                          Title #{fi + 1}
                        </label>
                        <input
                          type="text"
                          value={feat.title}
                          onChange={(e) => {
                            const next = [...form.features];
                            next[fi] = { ...feat, title: e.target.value };
                            setForm({ ...form, features: next });
                          }}
                          className="w-full h-9 px-2.5 !bg-transparent !border-0 !ring-0 text-xs focus:!outline-none"
                        />
                      </div>
                      <div className="col-span-3 relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600">
                        <label className="absolute -top-2 left-2 bg-white dark:bg-zinc-900 px-1 !text-[10px] font-semibold !text-slate-500">
                          Description
                        </label>
                        <input
                          type="text"
                          value={feat.text}
                          onChange={(e) => {
                            const next = [...form.features];
                            next[fi] = { ...feat, text: e.target.value };
                            setForm({ ...form, features: next });
                          }}
                          className="w-full h-9 px-2.5 !bg-transparent !border-0 !ring-0 text-xs focus:!outline-none"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200/70 dark:border-zinc-800 space-y-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Right-Side Commercial Quotation (RFQ) Card
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600">
                    <label className="absolute -top-2 left-2 bg-white dark:bg-zinc-900 px-1 !text-[10px] font-semibold !text-slate-500">
                      RFQ Card Title
                    </label>
                    <input
                      type="text"
                      value={form.rfqTitle}
                      onChange={(e) => setForm({ ...form, rfqTitle: e.target.value })}
                      placeholder="Request a Commercial Quotation"
                      className="w-full h-9 px-2.5 !bg-transparent !border-0 !ring-0 text-xs focus:!outline-none"
                    />
                  </div>
                  <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600">
                    <label className="absolute -top-2 left-2 bg-white dark:bg-zinc-900 px-1 !text-[10px] font-semibold !text-slate-500">
                      RFQ Button Label
                    </label>
                    <input
                      type="text"
                      value={form.rfqCtaLabel}
                      onChange={(e) => setForm({ ...form, rfqCtaLabel: e.target.value })}
                      placeholder="Request Custom RFQ"
                      className="w-full h-9 px-2.5 !bg-transparent !border-0 !ring-0 text-xs focus:!outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2 relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600">
                    <label className="absolute -top-2 left-2 bg-white dark:bg-zinc-900 px-1 !text-[10px] font-semibold !text-slate-500">
                      RFQ Card Description
                    </label>
                    <input
                      type="text"
                      value={form.rfqDescription}
                      onChange={(e) => setForm({ ...form, rfqDescription: e.target.value })}
                      className="w-full h-9 px-2.5 !bg-transparent !border-0 !ring-0 text-xs focus:!outline-none"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  {form.rfqStats.map((st, si) => (
                    <div key={si} className="space-y-3">
                      <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                        <label className="absolute -top-2 left-2 bg-white dark:bg-zinc-900 px-1 !text-[10px] font-semibold !text-slate-500">
                          Stat #{si + 1} Label
                        </label>
                        <input
                          type="text"
                          value={st.label}
                          onChange={(e) => {
                            const next = [...form.rfqStats];
                            next[si] = { ...st, label: e.target.value };
                            setForm({ ...form, rfqStats: next });
                          }}
                          placeholder="Stat Label"
                          className="w-full h-9 px-2.5 !bg-transparent !border-0 !ring-0 text-xs text-slate-800 dark:text-zinc-100 focus:!outline-none"
                        />
                      </div>
                      <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                        <label className="absolute -top-2 left-2 bg-white dark:bg-zinc-900 px-1 !text-[10px] font-semibold !text-slate-500">
                          Stat #{si + 1} Value
                        </label>
                        <input
                          type="text"
                          value={st.value}
                          onChange={(e) => {
                            const next = [...form.rfqStats];
                            next[si] = { ...st, value: e.target.value };
                            setForm({ ...form, rfqStats: next });
                          }}
                          placeholder="Stat Value"
                          className="w-full h-9 px-2.5 !bg-transparent !border-0 !ring-0 text-xs font-semibold text-slate-800 dark:text-zinc-100 focus:!outline-none"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="relative flex-1 rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
                <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                  {form.position === "mid" || form.position === "sidebar"
                    ? "Background Image URL (Optional)"
                    : "Banner Image URL *"}
                </label>
                <input
                  type="text"
                  value={form.image}
                  onChange={(e) => setForm({ ...form, image: e.target.value })}
                  placeholder={
                    form.position === "mid" || form.position === "sidebar"
                      ? "Optional — leave empty for signature dark background"
                      : "https://... or upload image"
                  }
                  required={form.position !== "mid" && form.position !== "sidebar"}
                  className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
                />
              </div>
              <label className="h-11 px-4 rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer text-xs font-semibold text-slate-700 dark:text-zinc-200 shrink-0">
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
            {form.image && (
              <div className="rounded-[5px] overflow-hidden border border-slate-200 dark:border-zinc-700 bg-slate-50 h-36 p-2 flex items-center justify-center">
                <img
                  src={form.image}
                  alt="Preview"
                  className="w-full h-full object-contain rounded-[4px]"
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
              <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                Target Link *
              </label>
              <input
                type="text"
                value={form.link}
                onChange={(e) => setForm({ ...form, link: e.target.value })}
                placeholder="/shop"
                required
                className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
              />
            </div>

            <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
              <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                Placement
              </label>
              <select
                value={form.position}
                onChange={(e) =>
                  setForm({ ...form, position: e.target.value as any })
                }
                className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 !rounded-none text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
              >
                <option value="hero">Hero Banner</option>
                <option value="mid">Mid Promo Banner</option>
                <option value="sidebar">Wholesale / B2B Section</option>
              </select>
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

          <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700 dark:text-zinc-200">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              className="w-4 h-4 accent-indigo-600"
            />
            <span>Publish Banner Immediately</span>
          </label>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="h-9 px-4 !rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 text-xs font-semibold text-slate-700 dark:text-zinc-200 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-9 px-4 !rounded-[5px] bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors disabled:opacity-50"
            >
              {saving
                ? "Saving..."
                : editingBanner
                ? "Save Changes"
                : "Create Banner"}
            </button>
          </div>
        </form>
      </AdminModal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Banner"
        description={`Are you sure you want to delete "${deleteTarget?.title}"? This action cannot be undone.`}
        confirmLabel="Delete Banner"
      />
    </div>
  );
}
