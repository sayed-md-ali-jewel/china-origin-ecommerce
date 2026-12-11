"use client";

import React, { useMemo, useState } from "react";
import { Truck, RotateCcw, MapPin, Banknote, Smartphone, CreditCard } from "lucide-react";
import { formatBDT } from "./formatBDT";
import { ModernSelect } from "@/components/ui/ModernSelect";
import { useSiteSettings } from "@/components/layout/StorefrontShell";

const DISTRICTS = [
  { id: "dhaka", label: "Dhaka Metro", isDhaka: true, minDays: 1, maxDays: 2, etaLabel: "24–48 hrs" },
  { id: "chattogram", label: "Chattogram", isDhaka: false, minDays: 2, maxDays: 3, etaLabel: "2–3 business days" },
  { id: "sylhet", label: "Sylhet", isDhaka: false, minDays: 2, maxDays: 3, etaLabel: "2–3 business days" },
  { id: "rajshahi", label: "Rajshahi", isDhaka: false, minDays: 2, maxDays: 3, etaLabel: "2–3 business days" },
  { id: "khulna", label: "Khulna", isDhaka: false, minDays: 2, maxDays: 3, etaLabel: "2–3 business days" },
  { id: "nationwide", label: "Other Nationwide", isDhaka: false, minDays: 2, maxDays: 4, etaLabel: "2–4 business days" },
];

export function DeliveryEstimator() {
  const siteSettings = useSiteSettings();
  const insideDhakaFee = siteSettings.shipping?.insideDhakaFee ?? 60;
  const outsideDhakaFee = siteSettings.shipping?.outsideDhakaFee ?? 120;
  const [districtId, setDistrictId] = useState("dhaka");
  const selected = DISTRICTS.find((d) => d.id === districtId) || DISTRICTS[0];
  const selectedFee = selected.isDhaka ? insideDhakaFee : outsideDhakaFee;

  const etaRange = useMemo(() => {
    const start = new Date();
    start.setDate(start.getDate() + selected.minDays);
    const end = new Date();
    end.setDate(end.getDate() + selected.maxDays);
    const fmt = (d: Date) =>
      d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
    return `${fmt(start)} – ${fmt(end)}`;
  }, [selected.minDays, selected.maxDays]);

  return (
    <div className="rounded-2xl border border-[var(--sf-border)] bg-[var(--sf-surface-bg)] p-4 space-y-3 text-xs dark:border-zinc-800 dark:bg-zinc-900/50">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--sf-border)] dark:border-zinc-800">
        <div className="flex items-center gap-1.5 font-semibold text-[var(--sf-title)] dark:text-zinc-100">
          <MapPin className="h-3.5 w-3.5 text-[var(--sf-accent)]" />
          <span>Deliver to</span>
        </div>
        <ModernSelect
          value={districtId}
          onChange={setDistrictId}
          ariaLabel="Select delivery district"
          align="right"
          triggerClassName="h-8 rounded-lg"
          options={DISTRICTS.map((d) => ({ value: d.id, label: d.label }))}
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-start gap-2.5">
          <Truck className="h-4 w-4 text-zinc-700 dark:text-zinc-300 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-zinc-900 dark:text-zinc-100">
              Fast Dispatch · {selected.label}: {formatBDT(selectedFee)} ({selected.etaLabel})
            </p>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Estimated arrival: <strong className="text-zinc-700 dark:text-zinc-200">{etaRange}</strong>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <RotateCcw className="h-4 w-4 text-zinc-700 dark:text-zinc-300 shrink-0" />
          <p className="text-zinc-700 dark:text-zinc-300">
            <strong className="text-zinc-900 dark:text-zinc-100">7-Day Easy Exchange</strong> on unworn garments with tags
          </p>
        </div>
      </div>

      {/* Payment Badges */}
      <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-zinc-200/70 dark:border-zinc-800">
        <span className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-zinc-700 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300">
          <Banknote className="h-3 w-3 text-emerald-600" />
          Cash on Delivery
        </span>
        <span className="inline-flex items-center gap-1 rounded-md border border-pink-200 bg-pink-50/70 px-2 py-0.5 text-[10px] font-semibold text-pink-700 dark:border-pink-900/50 dark:bg-pink-950/30 dark:text-pink-300">
          <Smartphone className="h-3 w-3" />
          bKash
        </span>
        <span className="inline-flex items-center gap-1 rounded-md border border-orange-200 bg-orange-50/70 px-2 py-0.5 text-[10px] font-semibold text-orange-700 dark:border-orange-900/50 dark:bg-orange-950/30 dark:text-orange-300">
          Nagad
        </span>
        <span className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-zinc-700 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300">
          <CreditCard className="h-3 w-3" />
          Cards
        </span>
      </div>
    </div>
  );
}
