"use client";

import React, { useEffect, useState } from "react";
import { Loader2, Plus, Save, Trash2, Truck, MapPin } from "lucide-react";
import { toast } from "sonner";
import { BD_DISTRICT_AREAS } from "@/lib/bdLocations";
import {
  DEFAULT_SHIPPING_CONFIG,
  IShippingConfig,
} from "@/lib/shipping";
import { ModernSelect } from "@/components/ui/ModernSelect";
import { AdminButton, AdminEmptyState } from "./ui/AdminUI";

const ALL_DISTRICTS = Object.keys(BD_DISTRICT_AREAS);

export default function AdminShippingSettingsClient() {
  const [config, setConfig] = useState<IShippingConfig>(DEFAULT_SHIPPING_CONFIG);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newDistrict, setNewDistrict] = useState("Gazipur");
  const [newFee, setNewFee] = useState("80");

  useEffect(() => {
    fetch("/api/shipping-settings")
      .then((r) => r.json())
      .then((data) => {
        const overrides = Array.isArray(data?.districtOverrides)
          ? data.districtOverrides
          : [];
        setConfig({
          insideDhakaFee: Number(data?.insideDhakaFee ?? 60),
          outsideDhakaFee: Number(data?.outsideDhakaFee ?? 120),
          expressFee: Number(data?.expressFee ?? 150),
          freeShippingThreshold: Number(data?.freeShippingThreshold ?? 2500),
          districtOverrides: overrides,
        });
        const used = new Set(overrides.map((o: any) => o.district));
        const firstAvailable = ALL_DISTRICTS.find((d) => !used.has(d));
        if (firstAvailable) setNewDistrict(firstAvailable);
      })
      .catch(() => toast.error("Failed to load shipping settings"))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/shipping-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save settings");
      setConfig(data);
      toast.success("Shipping rates updated");
    } catch (err: any) {
      toast.error(err.message || "Could not update shipping rates");
    } finally {
      setSaving(false);
    }
  };

  const addedDistricts = new Set(config.districtOverrides.map((o) => o.district));

  const handleAddOverride = () => {
    const feeNum = Math.max(0, Math.round(Number(newFee) || 0));
    if (!newDistrict || addedDistricts.has(newDistrict)) return;
    const nextOverrides = [
      ...config.districtOverrides,
      { district: newDistrict, fee: feeNum },
    ];
    setConfig((prev) => ({
      ...prev,
      districtOverrides: nextOverrides,
    }));
    const used = new Set(nextOverrides.map((o) => o.district));
    const nextAvailable = ALL_DISTRICTS.find((d) => !used.has(d));
    if (nextAvailable) setNewDistrict(nextAvailable);
  };

  const handleRemoveOverride = (district: string) => {
    setConfig((prev) => ({
      ...prev,
      districtOverrides: prev.districtOverrides.filter(
        (o) => o.district !== district
      ),
    }));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-xs text-slate-500">
        <Loader2 className="mr-2 h-4 w-4 animate-spin text-indigo-600" />
        Loading shipping configuration...
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="w-full space-y-5">
      {/* Base Delivery Rates */}
      <div className="rounded-[10px] border border-[#E8EAEF] bg-white p-6 space-y-5 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3.5 dark:border-zinc-800">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400">
            <Truck className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Standard &amp; Express Shipping Rates (BDT)
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              Base delivery fees applied dynamically at checkout and order creation.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
          <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-indigo-600 transition-colors">
            <label
              htmlFor="inside-dhaka-fee"
              className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500"
            >
              Inside Dhaka Standard (৳)
            </label>
            <input
              id="inside-dhaka-fee"
              type="number"
              min={0}
              value={config.insideDhakaFee}
              onChange={(e) =>
                setConfig((p) => ({
                  ...p,
                  insideDhakaFee: Math.max(0, Number(e.target.value) || 0),
                }))
              }
              className="h-11 w-full !bg-transparent !border-0 !ring-0 px-3 text-[13px] font-semibold tabular-nums text-slate-900 dark:text-zinc-100 focus:!outline-none"
            />
          </div>

          <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-indigo-600 transition-colors">
            <label
              htmlFor="outside-dhaka-fee"
              className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500"
            >
              Outside Dhaka Default (৳)
            </label>
            <input
              id="outside-dhaka-fee"
              type="number"
              min={0}
              value={config.outsideDhakaFee}
              onChange={(e) =>
                setConfig((p) => ({
                  ...p,
                  outsideDhakaFee: Math.max(0, Number(e.target.value) || 0),
                }))
              }
              className="h-11 w-full !bg-transparent !border-0 !ring-0 px-3 text-[13px] font-semibold tabular-nums text-slate-900 dark:text-zinc-100 focus:!outline-none"
            />
          </div>

          <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-indigo-600 transition-colors">
            <label
              htmlFor="express-fee"
              className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500"
            >
              Priority Express Fee (৳)
            </label>
            <input
              id="express-fee"
              type="number"
              min={0}
              value={config.expressFee}
              onChange={(e) =>
                setConfig((p) => ({
                  ...p,
                  expressFee: Math.max(0, Number(e.target.value) || 0),
                }))
              }
              className="h-11 w-full !bg-transparent !border-0 !ring-0 px-3 text-[13px] font-semibold tabular-nums text-slate-900 dark:text-zinc-100 focus:!outline-none"
            />
          </div>

          <div className="relative rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-indigo-600 transition-colors">
            <label
              htmlFor="free-threshold"
              className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500"
            >
              Free Shipping Threshold (৳, 0 = off)
            </label>
            <input
              id="free-threshold"
              type="number"
              min={0}
              value={config.freeShippingThreshold}
              onChange={(e) =>
                setConfig((p) => ({
                  ...p,
                  freeShippingThreshold: Math.max(0, Number(e.target.value) || 0),
                }))
              }
              className="h-11 w-full !bg-transparent !border-0 !ring-0 px-3 text-[13px] font-semibold tabular-nums text-slate-900 dark:text-zinc-100 focus:!outline-none"
            />
          </div>
        </div>
      </div>

      {/* Per-District Custom Overrides */}
      <div className="rounded-[10px] border border-[#E8EAEF] bg-white p-6 space-y-5 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3.5 dark:border-zinc-800">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400">
            <MapPin className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Per-District Custom Rates (Optional)
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              Override the default rate for specific districts (e.g. Gazipur, Narayanganj, Chattogram).
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <div className="relative w-full sm:w-60">
            <span className="pointer-events-none absolute -top-2 left-2.5 z-10 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500">
              Select District
            </span>
            <ModernSelect
              value={newDistrict}
              onChange={setNewDistrict}
              ariaLabel="Select district for custom shipping fee"
              className="w-full"
              triggerClassName="w-full h-10 !rounded-[5px] border-slate-200 dark:border-zinc-700"
              options={ALL_DISTRICTS.map((d) => {
                const isAdded = addedDistricts.has(d);
                return {
                  value: d,
                  label: isAdded ? `${d} (Added)` : d,
                  disabled: isAdded,
                };
              })}
            />
          </div>

          <div className="relative w-32 rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-indigo-600 transition-colors">
            <label
              htmlFor="override-fee"
              className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-slate-500"
            >
              Custom Fee (৳)
            </label>
            <input
              id="override-fee"
              type="number"
              min={0}
              value={newFee}
              onChange={(e) => setNewFee(e.target.value)}
              placeholder="80"
              className="h-10 w-full !bg-transparent !border-0 !ring-0 px-3 text-[13px] font-semibold tabular-nums text-slate-900 dark:text-zinc-100 focus:!outline-none"
            />
          </div>

          <AdminButton
            type="button"
            variant="primary"
            disabled={!newDistrict || addedDistricts.has(newDistrict)}
            onClick={handleAddOverride}
            className="h-10 px-4 !rounded-[5px] whitespace-nowrap shadow-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            Add / Update
          </AdminButton>
        </div>

        {config.districtOverrides.length === 0 ? (
          <AdminEmptyState
            icon={<MapPin className="h-5 w-5" />}
            title="No per-district overrides configured"
            description="All districts currently use the Inside Dhaka / Outside Dhaka default fees above."
          />
        ) : (
          <div className="flex flex-wrap gap-2">
            {config.districtOverrides.map((ov) => (
              <div
                key={ov.district}
                className="inline-flex items-center gap-2.5 rounded-[6px] border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs hover:border-indigo-300 dark:border-zinc-800 dark:bg-zinc-950/60 transition-colors"
              >
                <span className="font-semibold text-slate-800 dark:text-zinc-100">
                  {ov.district}
                </span>
                <span className="rounded bg-indigo-50 px-1.5 py-0.5 font-mono text-[11px] font-bold text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400 tabular-nums">
                  ৳{ov.fee}
                </span>
                <button
                  type="button"
                  onClick={() => handleRemoveOverride(ov.district)}
                  className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 transition-colors"
                  title="Remove override"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex justify-end">
        <AdminButton
          type="submit"
          loading={saving}
          className="h-10 px-6 !rounded-[5px]"
        >
          <Save className="h-4 w-4" />
          Save Shipping Rates
        </AdminButton>
      </div>
    </form>
  );
}
