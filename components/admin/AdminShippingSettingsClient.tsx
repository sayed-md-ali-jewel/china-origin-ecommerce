"use client";

import React, { useEffect, useState } from "react";
import { Loader2, Plus, Save, Trash2, Truck } from "lucide-react";
import { toast } from "sonner";
import { BD_DISTRICT_AREAS } from "@/lib/bdLocations";
import {
  DEFAULT_SHIPPING_CONFIG,
  IShippingConfig,
} from "@/lib/shipping";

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
        setConfig({
          insideDhakaFee: Number(data?.insideDhakaFee ?? 60),
          outsideDhakaFee: Number(data?.outsideDhakaFee ?? 120),
          expressFee: Number(data?.expressFee ?? 150),
          freeShippingThreshold: Number(data?.freeShippingThreshold ?? 2500),
          districtOverrides: Array.isArray(data?.districtOverrides)
            ? data.districtOverrides
            : [],
        });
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

  const handleAddOverride = () => {
    const feeNum = Math.max(0, Math.round(Number(newFee) || 0));
    if (!newDistrict) return;
    setConfig((prev) => {
      const filtered = prev.districtOverrides.filter(
        (o) => o.district !== newDistrict
      );
      return {
        ...prev,
        districtOverrides: [...filtered, { district: newDistrict, fee: feeNum }],
      };
    });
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
      <div className="flex items-center justify-center py-20 text-sm text-zinc-500">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        Loading shipping configuration...
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-4xl">
      {/* Base Delivery Rates */}
      <div className="rounded-xl border border-zinc-200 bg-white p-6 space-y-5 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center gap-2 border-b border-zinc-100 pb-3 dark:border-zinc-800">
          <Truck className="h-4 w-4 text-amber-600" />
          <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-white">
            Standard &amp; Express Shipping Rates (BDT)
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Inside Dhaka Standard Fee (৳)
            </label>
            <input
              type="number"
              min={0}
              value={config.insideDhakaFee}
              onChange={(e) =>
                setConfig((p) => ({
                  ...p,
                  insideDhakaFee: Math.max(0, Number(e.target.value) || 0),
                }))
              }
              className="h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Outside Dhaka Default Fee (৳)
            </label>
            <input
              type="number"
              min={0}
              value={config.outsideDhakaFee}
              onChange={(e) =>
                setConfig((p) => ({
                  ...p,
                  outsideDhakaFee: Math.max(0, Number(e.target.value) || 0),
                }))
              }
              className="h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Priority Express Delivery Fee (৳)
            </label>
            <input
              type="number"
              min={0}
              value={config.expressFee}
              onChange={(e) =>
                setConfig((p) => ({
                  ...p,
                  expressFee: Math.max(0, Number(e.target.value) || 0),
                }))
              }
              className="h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Free Standard Shipping Threshold (৳, 0 = disabled)
            </label>
            <input
              type="number"
              min={0}
              value={config.freeShippingThreshold}
              onChange={(e) =>
                setConfig((p) => ({
                  ...p,
                  freeShippingThreshold: Math.max(0, Number(e.target.value) || 0),
                }))
              }
              className="h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            />
          </div>
        </div>
      </div>

      {/* Per-District Custom Overrides */}
      <div className="rounded-xl border border-zinc-200 bg-white p-6 space-y-4 dark:border-zinc-800 dark:bg-zinc-900">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-white">
            Per-District Custom Rates (Optional)
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Override the default rate for specific districts (e.g. Gazipur, Narayanganj, Chattogram).
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <select
            value={newDistrict}
            onChange={(e) => setNewDistrict(e.target.value)}
            className="h-10 flex-1 rounded-lg border border-zinc-300 bg-white px-3 text-sm dark:border-zinc-700 dark:bg-zinc-950"
          >
            {ALL_DISTRICTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <input
            type="number"
            min={0}
            value={newFee}
            onChange={(e) => setNewFee(e.target.value)}
            placeholder="Fee (৳)"
            className="h-10 w-full sm:w-32 rounded-lg border border-zinc-300 bg-white px-3 text-sm dark:border-zinc-700 dark:bg-zinc-950"
          />
          <button
            type="button"
            onClick={handleAddOverride}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-zinc-900 bg-zinc-900 px-4 text-xs font-semibold text-white hover:bg-zinc-800 dark:border-amber-500 dark:bg-amber-500 dark:text-zinc-950"
          >
            <Plus className="h-3.5 w-3.5" />
            Add / Update
          </button>
        </div>

        {config.districtOverrides.length > 0 && (
          <div className="divide-y divide-zinc-100 rounded-lg border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
            {config.districtOverrides.map((ov) => (
              <div
                key={ov.district}
                className="flex items-center justify-between px-4 py-2.5 text-sm"
              >
                <span className="font-medium text-zinc-900 dark:text-white">
                  {ov.district}
                </span>
                <div className="flex items-center gap-3">
                  <span className="font-semibold tabular-nums text-zinc-700 dark:text-zinc-300">
                    ৳{ov.fee}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveOverride(ov.district)}
                    className="rounded p-1 text-zinc-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                    title="Remove override"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-zinc-950 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-zinc-800 disabled:opacity-60 dark:bg-amber-500 dark:text-zinc-950"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save Shipping Rates
        </button>
      </div>
    </form>
  );
}
