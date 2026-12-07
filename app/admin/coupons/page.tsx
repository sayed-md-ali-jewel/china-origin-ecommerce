"use client";

import { useState, useEffect } from "react";
import { ICoupon } from "@/types";
import { formatDate } from "@/lib/utils";
import { Plus, Save } from "lucide-react";
import { ModernDatePicker } from "@/components/ui/ModernDatePicker";
import { toast } from "sonner";
import {
  AdminPage,
  AdminPageHeader,
  AdminBadge,
  AdminModal,
} from "@/components/admin/ui/AdminUI";

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<ICoupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);

  const [formData, setFormData] = useState({
    code: "",
    discountType: "percentage",
    value: 15,
    minPurchase: 100,
    expiry: "2027-12-31",
    usageLimit: 500,
  });

  const fetchCoupons = async () => {
    try {
      const res = await fetch("/api/coupons");
      const data = await res.json();
      if (res.ok) setCoupons(data.coupons || []);
    } catch {
      toast.error("Failed to load coupons");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCoupons();
  }, []);

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.code || formData.value <= 0) return;

    setIsCreating(true);
    try {
      const res = await fetch("/api/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create coupon");

      toast.success("Coupon code created successfully!");
      setCoupons([data, ...coupons]);
      setFormData({
        code: "",
        discountType: "percentage",
        value: 15,
        minPurchase: 100,
        expiry: "2027-12-31",
        usageLimit: 500,
      });
      setCreateModalOpen(false);
    } catch (err: any) {
      toast.error(err.message || "Failed to create coupon");
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <AdminPage>
      <AdminPageHeader
        title="Promotional Coupons & Commercial Discounts"
        description="Configure promotional discount campaign codes, minimum cart thresholds, and usage limits."
      />

      {/* Toolbar Header */}
      <div className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[5px] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h3 className="text-[13px] font-bold text-slate-900 dark:text-zinc-100">
            Active Campaign Codes
          </h3>
          <span className="px-2 py-0.5 rounded-[4px] bg-slate-100 dark:bg-zinc-800 text-[11px] font-bold text-slate-600 dark:text-zinc-300 tabular-nums">
            {coupons.length}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setCreateModalOpen(true)}
          className="inline-flex items-center gap-1.5 h-9 px-3.5 !rounded-[5px] bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          Create Campaign Code
        </button>
      </div>

      {/* Coupons Grid / Card View */}
      {loading ? (
        <div className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[5px] p-10 text-center text-xs text-slate-400">
          Loading coupons...
        </div>
      ) : coupons.length === 0 ? (
        <div className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[5px] p-10 text-center text-xs text-slate-400">
          No promotional coupons created yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {coupons.map((c) => {
            const isExpired = Boolean(c.expiry && new Date(c.expiry) < new Date());
            const usagePct =
              c.usageLimit && c.usageLimit > 0
                ? Math.min(100, Math.round(((c.usedCount || 0) / c.usageLimit) * 100))
                : 0;

            return (
              <div
                key={c._id}
                className="bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-[5px] p-4 flex flex-col justify-between gap-3.5 hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors"
              >
                {/* Top Row: Code + Status */}
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center px-2.5 py-1 rounded-[4px] bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200/80 dark:border-indigo-800 font-mono font-bold text-[12px] text-indigo-700 dark:text-indigo-300">
                    {c.code}
                  </span>
                  <AdminBadge
                    variant={isExpired ? "danger" : "success"}
                    dot
                    className="!rounded-[4px]"
                  >
                    {isExpired ? "Expired" : "Active"}
                  </AdminBadge>
                </div>

                {/* Discount Hero */}
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                    {c.discountType === "percentage" ? "Percentage Discount" : "Fixed Discount"}
                  </p>
                  <p className="text-xl font-bold text-slate-900 dark:text-zinc-50 tracking-tight tabular-nums mt-0.5">
                    {c.discountType === "percentage"
                      ? `${c.value}% OFF`
                      : `৳${c.value} OFF`}
                  </p>
                </div>

                {/* Details */}
                <div className="pt-3 border-t border-slate-100 dark:border-zinc-800 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Min Order Spend</span>
                    <span className="font-mono font-semibold text-slate-800 dark:text-zinc-200 tabular-nums">
                      ৳{c.minPurchase || 0}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Valid Until</span>
                    <span className="font-medium text-slate-800 dark:text-zinc-200">
                      {formatDate(c.expiry)}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Redemptions</span>
                      <span className="font-mono font-semibold text-slate-800 dark:text-zinc-200 tabular-nums">
                        {c.usedCount} / {c.usageLimit || "∞"}
                      </span>
                    </div>
                    {c.usageLimit && c.usageLimit > 0 ? (
                      <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-zinc-800 overflow-hidden">
                        <div
                          className="h-full bg-indigo-600 rounded-full transition-all"
                          style={{ width: `${usagePct}%` }}
                        />
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Campaign Code Modal */}
      <AdminModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="Create Campaign Code"
        subtitle="Publish a new retail or B2B promotional code."
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleCreateCoupon} className="space-y-6 py-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
              <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                Promo Code *
              </label>
              <input
                type="text"
                value={formData.code}
                onChange={(e) =>
                  setFormData({ ...formData, code: e.target.value.toUpperCase() })
                }
                placeholder="e.g. VIP20"
                required
                className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 font-mono font-bold uppercase text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
              />
            </div>

            <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
              <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                Discount Type *
              </label>
              <select
                value={formData.discountType}
                onChange={(e) =>
                  setFormData({ ...formData, discountType: e.target.value })
                }
                className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 !rounded-none text-[13px] font-medium text-slate-800 dark:text-zinc-100 focus:!outline-none cursor-pointer"
              >
                <option value="percentage">Percentage Off (%)</option>
                <option value="fixed">Fixed Amount Off (৳)</option>
              </select>
            </div>

            <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
              <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                Discount Value *
              </label>
              <input
                type="number"
                value={formData.value}
                onChange={(e) =>
                  setFormData({ ...formData, value: parseFloat(e.target.value) || 0 })
                }
                required
                className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 font-bold text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
              />
            </div>

            <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
              <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                Min Cart Spend (৳)
              </label>
              <input
                type="number"
                value={formData.minPurchase}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    minPurchase: parseFloat(e.target.value) || 0,
                  })
                }
                className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 font-medium text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
              />
            </div>

            <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900">
              <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500 z-10">
                Expiry Date
              </label>
              <ModernDatePicker
                value={formData.expiry}
                onChange={(val) => setFormData({ ...formData, expiry: val })}
                presetMode="future"
                placeholder="Select expiry date"
                className="w-full"
                triggerClassName="w-full h-11 !border-0 !ring-0 !rounded-[5px]"
              />
            </div>

            <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 transition-colors">
              <label className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
                Max Usage Cap
              </label>
              <input
                type="number"
                value={formData.usageLimit}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    usageLimit: parseInt(e.target.value) || 0,
                  })
                }
                className="w-full h-11 px-3 !bg-transparent !border-0 !ring-0 font-medium text-[13px] text-slate-800 dark:text-zinc-100 focus:!outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => setCreateModalOpen(false)}
              className="h-9 px-4 !rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 text-xs font-semibold text-slate-700 dark:text-zinc-200 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isCreating}
              className="h-9 px-4 !rounded-[5px] bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              {isCreating ? "Saving..." : "Save & Publish Coupon"}
            </button>
          </div>
        </form>
      </AdminModal>
    </AdminPage>
  );
}
