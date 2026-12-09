"use client";

import React, { useEffect, useState } from "react";
import { Truck, Loader2, Calculator, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { AdminModal, AdminButton, AdminField } from "./ui/AdminUI";
import { ModernSelect } from "@/components/ui/ModernSelect";

interface CourierBookingModalProps {
  open: boolean;
  onClose: () => void;
  order: any;
  onSuccess: () => Promise<void> | void;
}

export function CourierBookingModal({
  open,
  onClose,
  order,
  onSuccess,
}: CourierBookingModalProps) {
  const [provider, setProvider] = useState<"steadfast" | "pathao">("steadfast");
  const [recipientName, setRecipientName] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [recipientAddress, setRecipientAddress] = useState("");
  const [codAmount, setCodAmount] = useState(0);
  const [weight, setWeight] = useState("0.5");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Pathao-specific states
  const [stores, setStores] = useState<any[]>([]);
  const [storeId, setStoreId] = useState("");
  const [cities, setCities] = useState<any[]>([]);
  const [zones, setZones] = useState<any[]>([]);
  const [areas, setAreas] = useState<any[]>([]);
  const [cityId, setCityId] = useState<number>(1);
  const [zoneId, setZoneId] = useState<number>(0);
  const [areaId, setAreaId] = useState<number>(0);
  const [loadingPathao, setLoadingPathao] = useState(false);
  const [priceEstimate, setPriceEstimate] = useState<number | null>(null);
  const [estimating, setEstimating] = useState(false);

  useEffect(() => {
    if (!open || !order) return;
    const addr = [
      order.shippingAddress?.street,
      order.shippingAddress?.city,
      order.shippingAddress?.state,
      order.shippingAddress?.postalCode,
    ]
      .filter(Boolean)
      .join(", ");
    const autoCod =
      order.paymentStatus === "paid"
        ? 0
        : order.dueBalance && order.dueBalance > 0
        ? Math.round(order.dueBalance)
        : Math.round(order.totalPrice || 0);

    setRecipientName(order.customerName || "");
    setRecipientPhone(order.customerPhone || "");
    setRecipientAddress(addr);
    setCodAmount(autoCod);
    setWeight("0.5");
    setNote(order.notes || "");
    setPriceEstimate(null);
  }, [open, order]);

  useEffect(() => {
    if (!open || provider !== "pathao") return;
    setLoadingPathao(true);
    Promise.all([
      fetch("/api/courier/pathao?type=stores").then((r) => (r.ok ? r.json() : { stores: [] })),
      fetch("/api/courier/pathao?type=cities").then((r) => (r.ok ? r.json() : { cities: [] })),
    ])
      .then(([sData, cData]) => {
        const sList = sData.stores || [];
        const cList = cData.cities || [];
        setStores(sList);
        if (sList.length > 0 && !storeId) setStoreId(String(sList[0].store_id));
        setCities(cList);
        if (cList.length > 0) setCityId(Number(cList[0].city_id));
      })
      .catch(() => {})
      .finally(() => setLoadingPathao(false));
  }, [open, provider, storeId]);

  useEffect(() => {
    if (!open || provider !== "pathao" || !cityId) return;
    setZones([]);
    setAreas([]);
    setZoneId(0);
    setAreaId(0);
    fetch(`/api/courier/pathao?type=zones&cityId=${cityId}`)
      .then((r) => (r.ok ? r.json() : { zones: [] }))
      .then((data) => {
        const list = data.zones || [];
        setZones(list);
        if (list.length > 0) setZoneId(Number(list[0].zone_id));
      })
      .catch(() => {});
  }, [open, provider, cityId]);

  useEffect(() => {
    if (!open || provider !== "pathao" || !zoneId) return;
    setAreas([]);
    setAreaId(0);
    fetch(`/api/courier/pathao?type=areas&zoneId=${zoneId}`)
      .then((r) => (r.ok ? r.json() : { areas: [] }))
      .then((data) => {
        const list = data.areas || [];
        setAreas(list);
        if (list.length > 0) setAreaId(Number(list[0].area_id));
      })
      .catch(() => {});
  }, [open, provider, zoneId]);

  const handleEstimatePrice = async () => {
    if (!cityId || !zoneId) {
      toast.error("Select City and Zone first");
      return;
    }
    setEstimating(true);
    try {
      const res = await fetch("/api/courier/pathao", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storeId: storeId ? Number(storeId) : undefined,
          itemWeight: Number(weight) || 0.5,
          recipientCity: cityId,
          recipientZone: zoneId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to estimate charge");
      const fee = Number(data.estimate?.final_price ?? data.estimate?.price ?? 0);
      setPriceEstimate(fee);
    } catch (err: any) {
      toast.error(err.message || "Could not estimate Pathao delivery charge");
    } finally {
      setEstimating(false);
    }
  };

  const handleDispatch = async () => {
    if (!recipientName.trim() || !recipientPhone.trim() || !recipientAddress.trim()) {
      toast.error("Recipient name, phone, and address are required");
      return;
    }
    setSubmitting(true);
    try {
      const selectedCity = cities.find((c) => Number(c.city_id) === cityId);
      const selectedZone = zones.find((z) => Number(z.zone_id) === zoneId);
      const selectedArea = areas.find((a) => Number(a.area_id) === areaId);

      const res = await fetch("/api/admin/courier/dispatch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: order._id,
          provider,
          storeId: provider === "pathao" ? storeId : undefined,
          recipientName: recipientName.trim(),
          recipientPhone: recipientPhone.trim(),
          recipientAddress: recipientAddress.trim(),
          recipientCity: provider === "pathao" ? cityId : undefined,
          recipientZone: provider === "pathao" ? zoneId : undefined,
          recipientArea: provider === "pathao" && areaId ? areaId : undefined,
          cityName: selectedCity?.city_name,
          zoneName: selectedZone?.zone_name,
          areaName: selectedArea?.area_name,
          codAmount: Number(codAmount) || 0,
          weight: Number(weight) || 0.5,
          note: note.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Courier dispatch failed");
      toast.success(
        `Booked via ${provider.toUpperCase()} • CID: ${data.consignmentId}`
      );
      onClose();
      await onSuccess();
    } catch (err: any) {
      toast.error(err.message || "Failed to book courier");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminModal
      open={open}
      onClose={onClose}
      title="Book Courier Shipment"
      subtitle={`Dispatch Order #${order?.orderNumber || ""} with live validation & COD sync`}
      footer={
        <>
          <AdminButton variant="secondary" onClick={onClose}>
            Cancel
          </AdminButton>
          <AdminButton loading={submitting} onClick={handleDispatch}>
            <Truck className="w-3.5 h-3.5" />
            Confirm &amp; Book Parcel
          </AdminButton>
        </>
      }
    >
      <div className="space-y-4">
        <AdminField label="Courier Provider">
          <ModernSelect
            value={provider}
            onChange={(v: string) => setProvider(v as "steadfast" | "pathao")}
            options={[
              { value: "steadfast", label: "Steadfast Courier" },
              { value: "pathao", label: "Pathao Courier" },
            ]}
          />
        </AdminField>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <AdminField label="Recipient Name">
            <input
              type="text"
              value={recipientName}
              onChange={(e) => setRecipientName(e.target.value)}
              className="h-9 w-full rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 text-xs"
            />
          </AdminField>
          <AdminField label="Recipient Phone">
            <input
              type="text"
              value={recipientPhone}
              onChange={(e) => setRecipientPhone(e.target.value)}
              className="h-9 w-full rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 text-xs font-mono"
            />
          </AdminField>
        </div>

        <AdminField label="Delivery Address">
          <input
            type="text"
            value={recipientAddress}
            onChange={(e) => setRecipientAddress(e.target.value)}
            className="h-9 w-full rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 text-xs"
          />
        </AdminField>

        <div className="grid grid-cols-2 gap-3">
          <AdminField label="COD Amount (৳)">
            <input
              type="number"
              min={0}
              value={codAmount}
              onChange={(e) => setCodAmount(Math.max(0, Number(e.target.value) || 0))}
              className="h-9 w-full rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 text-xs font-mono"
            />
          </AdminField>
          <AdminField label="Parcel Weight (kg)">
            <input
              type="number"
              step="0.1"
              min={0.1}
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              className="h-9 w-full rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 text-xs font-mono"
            />
          </AdminField>
        </div>

        {provider === "pathao" && (
          <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-950/40 p-3 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-300">
                Pathao Store &amp; Location
              </span>
              {loadingPathao && <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" />}
            </div>

            {stores.length > 0 && (
              <AdminField label="Pickup Store">
                <select
                  value={storeId}
                  onChange={(e) => setStoreId(e.target.value)}
                  className="h-9 w-full rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 text-xs"
                >
                  {stores.map((s) => (
                    <option key={s.store_id} value={String(s.store_id)}>
                      {s.store_name} (ID: {s.store_id})
                    </option>
                  ))}
                </select>
              </AdminField>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <AdminField label="City">
                <select
                  value={cityId}
                  onChange={(e) => setCityId(Number(e.target.value))}
                  className="h-9 w-full rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 text-xs"
                >
                  {cities.map((c) => (
                    <option key={c.city_id} value={c.city_id}>
                      {c.city_name}
                    </option>
                  ))}
                </select>
              </AdminField>
              <AdminField label="Zone">
                <select
                  value={zoneId}
                  onChange={(e) => setZoneId(Number(e.target.value))}
                  className="h-9 w-full rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 text-xs"
                >
                  {zones.map((z) => (
                    <option key={z.zone_id} value={z.zone_id}>
                      {z.zone_name}
                    </option>
                  ))}
                </select>
              </AdminField>
              <AdminField label="Area">
                <select
                  value={areaId}
                  onChange={(e) => setAreaId(Number(e.target.value))}
                  className="h-9 w-full rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 text-xs"
                >
                  {areas.map((a) => (
                    <option key={a.area_id} value={a.area_id}>
                      {a.area_name}
                    </option>
                  ))}
                </select>
              </AdminField>
            </div>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                disabled={estimating}
                onClick={handleEstimatePrice}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline disabled:opacity-50"
              >
                {estimating ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Calculator className="h-3.5 w-3.5" />
                )}
                Estimate Delivery Charge
              </button>
              {priceEstimate !== null && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Est. Fee: ৳{priceEstimate}
                </span>
              )}
            </div>
          </div>
        )}

        <AdminField label="Delivery Instructions / Note">
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Optional courier instructions..."
            className="h-9 w-full rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 text-xs"
          />
        </AdminField>
      </div>
    </AdminModal>
  );
}
