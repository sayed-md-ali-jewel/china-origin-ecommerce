"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Truck,
  CheckCircle2,
  Plus,
  Building2,
  BookmarkPlus,
  Loader2,
  LocateFixed,
  Home,
  Briefcase,
  MapPin,
  Trash2,
  Pencil,
  Check,
  X,
  List,
} from "lucide-react";
import { formatBDT } from "@/components/products/pdp/formatBDT";
import { ComboboxInput } from "./ComboboxInput";
import { BD_DISTRICT_AREAS, getBdPostalCode } from "@/lib/bdLocations";
import {
  DEFAULT_SHIPPING_CONFIG,
  IShippingConfig,
  getDistrictShippingFee,
} from "@/lib/shipping";
import { toast } from "sonner";

export interface ShippingFormValues {
  name: string;
  phone: string;
  email: string;
  district: string;
  area: string;
  street: string;
  postalCode: string;
  notes: string;
}

interface CheckoutShippingSectionProps {
  values: ShippingFormValues;
  onChange: (field: keyof ShippingFormValues, value: string) => void;
  errors: Partial<Record<keyof ShippingFormValues, string>>;
  touched: Partial<Record<keyof ShippingFormValues, boolean>>;
  onBlurField: (field: keyof ShippingFormValues) => void;
  isAuthenticated: boolean;
  deliveryMethod: "standard" | "express";
  onChangeDeliveryMethod: (method: "standard" | "express") => void;
  subtotal: number;
  orderType: "retail" | "bulk";
  shippingConfig?: IShippingConfig;
}

const QUICK_NOTES = [
  "Call before delivery",
  "Leave with guard",
  "Gift packaging",
];

interface SavedAddressItem {
  _id?: string;
  label?: string;
  street: string;
  city: string;
  state: string;
  postalCode?: string;
}

const ADDRESS_LABEL_PRESETS = ["Home", "Office", "Warehouse", "Other"];

export function CheckoutShippingSection({
  values,
  onChange,
  errors,
  touched,
  onBlurField,
  isAuthenticated,
  deliveryMethod,
  onChangeDeliveryMethod,
  subtotal,
  orderType,
  shippingConfig = DEFAULT_SHIPPING_CONFIG,
}: CheckoutShippingSectionProps) {
  const [savedAddresses, setSavedAddresses] = useState<SavedAddressItem[]>([]);
  const [savingAddress, setSavingAddress] = useState(false);
  const [showSavePrompt, setShowSavePrompt] = useState(false);
  const [addressLabel, setAddressLabel] = useState("Home");
  const [locating, setLocating] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [editingLabel, setEditingLabel] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [selectedSavedId, setSelectedSavedId] = useState<string | null>(null);
  const [notesOpen, setNotesOpen] = useState(Boolean(values.notes));
  const [districtSearch, setDistrictSearch] = useState("");

  useEffect(() => {
    if (!isAuthenticated) {
      setSavedAddresses([]);
      return;
    }
    let cancelled = false;
    fetch("/api/account/addresses")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && Array.isArray(data?.addresses)) {
          setSavedAddresses(data.addresses);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  const handleSaveCurrentAddress = async () => {
    if (!values.street.trim() || !values.district.trim() || !values.area.trim()) {
      toast.error("Please fill District, Area, and Street Address first");
      return;
    }
    const cleanLabel = addressLabel.trim();
    if (!cleanLabel) {
      toast.error("Please enter a name for this address (e.g. Home, Office)");
      return;
    }
    setSavingAddress(true);
    try {
      const res = await fetch("/api/account/addresses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: cleanLabel,
          district: values.district,
          area: values.area,
          street: values.street,
          postalCode: values.postalCode,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save address");
      const list: SavedAddressItem[] = data.addresses || [];
      setSavedAddresses(list);
      const newest = list[list.length - 1];
      if (newest?._id) setSelectedSavedId(newest._id);
      setShowSavePrompt(false);
      toast.success(`"${cleanLabel}" saved to your account`);
    } catch (err: any) {
      toast.error(err.message || "Could not save address");
    } finally {
      setSavingAddress(false);
    }
  };

  const handleDeleteAddress = async (id: string) => {
    setDeletingId(id);
    try {
      const res = await fetch(
        `/api/account/addresses?id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete address");
      setSavedAddresses(data.addresses || []);
      if (selectedSavedId === id) {
        setSelectedSavedId(null);
      }
      toast.success("Address deleted");
    } catch (err: any) {
      toast.error(err.message || "Could not delete address");
    } finally {
      setDeletingId(null);
    }
  };

  const handleRenameAddress = async (id: string, nextLabel?: string) => {
    const clean = (nextLabel ?? editingLabel).trim();
    if (!clean) {
      toast.error("Please enter an address name");
      return;
    }
    setRenamingId(id);
    try {
      const res = await fetch("/api/account/addresses", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, label: clean }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to rename address");
      setSavedAddresses(data.addresses || []);
      setEditingAddressId(null);
      toast.success(`Address renamed to "${clean}"`);
    } catch (err: any) {
      toast.error(err.message || "Could not rename address");
    } finally {
      setRenamingId(null);
    }
  };

  const handleUseCurrentLocation = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      toast.error("Geolocation is not supported by your browser");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          const res = await fetch(
            `/api/geocode/reverse?lat=${encodeURIComponent(
              latitude
            )}&lon=${encodeURIComponent(longitude)}`
          );
          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.error || "Could not detect address");
          }
          setSelectedSavedId("new");
          if (data.district) onChange("district", data.district);
          if (data.area) onChange("area", data.area);
          if (data.street) onChange("street", data.street);
          if (data.postalCode) onChange("postalCode", data.postalCode);
          toast.success(
            data.area && data.district
              ? `Location detected: ${data.area}, ${data.district}`
              : "Location detected and form updated"
          );
        } catch (err: any) {
          toast.error(err.message || "Failed to resolve your current address");
        } finally {
          setLocating(false);
        }
      },
      (geoError) => {
        setLocating(false);
        if (geoError.code === geoError.PERMISSION_DENIED) {
          toast.error("Location permission denied. Please allow location access in your browser.");
        } else if (geoError.code === geoError.TIMEOUT) {
          toast.error("Location request timed out. Please try again.");
        } else {
          toast.error("Unable to detect your current location.");
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const districts = useMemo(() => {
    const all = Object.keys(BD_DISTRICT_AREAS);
    if (!districtSearch.trim()) return all;
    return all.filter((d) =>
      d.toLowerCase().includes(districtSearch.trim().toLowerCase())
    );
  }, [districtSearch]);

  const areas = BD_DISTRICT_AREAS[values.district] || [];
  const isDhaka = values.district === "Dhaka";
  const baseFee = getDistrictShippingFee(values.district, shippingConfig);
  const freeThreshold = shippingConfig.freeShippingThreshold;
  const remainingForFree =
    freeThreshold > 0 ? Math.max(0, freeThreshold - subtotal) : baseFee;
  const progressPct =
    freeThreshold > 0
      ? Math.min(100, Math.round((subtotal / freeThreshold) * 100))
      : 0;

  const etaText = useMemo(() => {
    const start = new Date();
    const end = new Date();
    if (deliveryMethod === "express") {
      start.setDate(start.getDate() + 1);
      end.setDate(end.getDate() + 1);
    } else if (isDhaka) {
      start.setDate(start.getDate() + 1);
      end.setDate(end.getDate() + 2);
    } else {
      start.setDate(start.getDate() + 2);
      end.setDate(end.getDate() + 3);
    }
    const fmt = (d: Date) =>
      d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
    return start.getTime() === end.getTime()
      ? fmt(start)
      : `${fmt(start)} – ${fmt(end)}`;
  }, [isDhaka, deliveryMethod]);

  const isPhoneValid = /^01[3-9]\d{8}$/.test(values.phone.replace(/\s|-/g, ""));

  return (
    <div className="space-y-6">
      {/* Saved Addresses for Signed-In Users (Only shown when real addresses exist) */}
      {isAuthenticated && savedAddresses.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">
              Saved Addresses ({savedAddresses.length})
            </p>
            <button
              type="button"
              onClick={() => setManageOpen((prev) => !prev)}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 hover:underline dark:text-amber-400"
            >
              <List className="h-3.5 w-3.5" />
              {manageOpen ? "Hide list" : "View all / Manage"}
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {savedAddresses.map((addr, i) => {
              const id = addr._id || String(i);
              const active = selectedSavedId === id;
              const displayName = addr.label?.trim() || `Address ${i + 1}`;
              const labelLower = displayName.toLowerCase();
              const LabelIcon =
                labelLower === "home"
                  ? Home
                  : labelLower === "office" || labelLower === "warehouse"
                  ? Briefcase
                  : MapPin;
              return (
                <div
                  key={id}
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setSelectedSavedId(id);
                    onChange("district", addr.city);
                    onChange("area", addr.state);
                    onChange("street", addr.street);
                    onChange("postalCode", addr.postalCode || "");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedSavedId(id);
                      onChange("district", addr.city);
                      onChange("area", addr.state);
                      onChange("street", addr.street);
                      onChange("postalCode", addr.postalCode || "");
                    }
                  }}
                  className={`group relative cursor-pointer rounded-[5px] border p-3 text-left text-xs transition-all ${
                    active
                      ? "border-zinc-950 bg-zinc-50 ring-1 ring-zinc-950 dark:border-amber-500 dark:bg-zinc-800"
                      : "border-zinc-200 hover:border-zinc-400 dark:border-zinc-800"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <p className="font-bold text-zinc-900 dark:text-white flex items-center gap-1.5 min-w-0">
                      <LabelIcon className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                      <span className="truncate">{displayName}</span>
                    </p>
                    {addr._id && (
                      <button
                        type="button"
                        title="Delete address"
                        disabled={deletingId === addr._id}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteAddress(addr._id!);
                        }}
                        className="rounded p-1 text-zinc-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 transition-colors shrink-0"
                      >
                        {deletingId === addr._id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-zinc-600 dark:text-zinc-300 line-clamp-1 mt-0.5">
                    {addr.street}
                  </p>
                  <p className="text-[11px] text-zinc-400 line-clamp-1">
                    {addr.state}, {addr.city}
                  </p>
                </div>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setSelectedSavedId("new");
                onChange("street", "");
              }}
              className={`rounded-[5px] border border-dashed p-3 text-left text-xs flex items-center gap-2 transition-colors ${
                selectedSavedId === "new"
                  ? "border-zinc-950 bg-zinc-50 dark:border-white dark:bg-zinc-800"
                  : "border-zinc-300 text-zinc-600 hover:border-zinc-500 dark:border-zinc-700 dark:text-zinc-400"
              }`}
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span className="font-semibold">Use another address</span>
            </button>
          </div>

          {manageOpen && (
            <div className="rounded-[5px] border border-zinc-200 bg-zinc-50/70 p-3 space-y-2 dark:border-zinc-800 dark:bg-zinc-900/60">
              <div className="flex items-center justify-between pb-1 border-b border-zinc-200 dark:border-zinc-800">
                <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
                  Manage Saved Addresses
                </span>
                <button
                  type="button"
                  onClick={() => setManageOpen(false)}
                  className="text-[11px] text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
                >
                  Close
                </button>
              </div>
              <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {savedAddresses.map((addr, i) => {
                  const id = addr._id || String(i);
                  const displayName = addr.label?.trim() || `Address ${i + 1}`;
                  const isEditing = editingAddressId === id;
                  return (
                    <div
                      key={id}
                      className="py-2.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        {isEditing ? (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {["Home", "Office", "Warehouse"].map((preset) => (
                              <button
                                key={preset}
                                type="button"
                                onClick={() => setEditingLabel(preset)}
                                className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                                  editingLabel === preset
                                    ? "border-zinc-900 bg-zinc-900 text-white dark:border-amber-500 dark:bg-amber-500 dark:text-zinc-950"
                                    : "border-zinc-300 bg-white text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                                }`}
                              >
                                {preset}
                              </button>
                            ))}
                            <input
                              type="text"
                              maxLength={40}
                              value={editingLabel}
                              onChange={(e) => setEditingLabel(e.target.value)}
                              placeholder="Address name..."
                              className="h-7 rounded-[4px] border border-zinc-300 bg-white px-2 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                            />
                            <button
                              type="button"
                              disabled={renamingId === id}
                              onClick={() => addr._id && handleRenameAddress(addr._id)}
                              className="inline-flex h-7 items-center gap-1 rounded-[4px] bg-zinc-900 px-2.5 text-[11px] font-semibold text-white hover:bg-zinc-800 dark:bg-amber-500 dark:text-zinc-950"
                            >
                              {renamingId === id ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <Check className="h-3 w-3" />
                              )}
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingAddressId(null)}
                              className="inline-flex h-7 items-center rounded-[4px] border border-zinc-300 bg-white px-2 text-[11px] text-zinc-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <p className="font-bold text-zinc-900 dark:text-white">
                              {displayName}
                            </p>
                            <p className="text-[11px] text-zinc-600 dark:text-zinc-300">
                              {addr.street}, {addr.state}, {addr.city}
                              {addr.postalCode ? ` - ${addr.postalCode}` : ""}
                            </p>
                          </>
                        )}
                      </div>
                      {!isEditing && addr._id && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingAddressId(id);
                              setEditingLabel(addr.label || "");
                            }}
                            className="inline-flex items-center gap-1 rounded-[4px] border border-zinc-300 bg-white px-2 py-1 text-[11px] font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                          >
                            <Pencil className="h-3 w-3" />
                            Rename
                          </button>
                          <button
                            type="button"
                            disabled={deletingId === addr._id}
                            onClick={() => handleDeleteAddress(addr._id!)}
                            className="inline-flex items-center gap-1 rounded-[4px] border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-medium text-rose-600 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-400"
                          >
                            {deletingId === addr._id ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <Trash2 className="h-3 w-3" />
                            )}
                            Delete
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Quick Current Location Action Bar */}
      <div
        style={{
          borderColor: "color-mix(in srgb, var(--sf-accent) 30%, transparent)",
          backgroundColor: "color-mix(in srgb, var(--sf-accent) 7%, transparent)",
        }}
        className="flex flex-wrap items-center justify-between gap-2 rounded-[5px] border px-3.5 py-2.5"
      >
        <div className="flex items-center gap-2 text-xs text-[var(--sf-title)] dark:text-zinc-300">
          <MapPin className="h-4 w-4 text-[var(--sf-accent)] shrink-0" />
          <span>Auto-fill District, Area, Street &amp; Postal Code using GPS</span>
        </div>
        <button
          type="button"
          disabled={locating}
          onClick={handleUseCurrentLocation}
          className="inline-flex items-center gap-1.5 rounded-[5px] border border-[var(--sf-btn-bg)] bg-[var(--sf-btn-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--sf-btn-text)] transition-colors hover:bg-[var(--sf-btn-hover)] disabled:opacity-60"
        >
          {locating ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <LocateFixed className="h-3.5 w-3.5" />
          )}
          {locating ? "Detecting location..." : "Use Current Location"}
        </button>
      </div>

      {/* Shipping Inputs (Outlined Notched-Label) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
        {/* Full Name */}
        <div className="space-y-1">
          <div
            className={`relative rounded-[5px] border bg-white dark:bg-zinc-900 transition-colors ${
              touched.name && errors.name
                ? "border-rose-400 focus-within:border-rose-500"
                : "border-zinc-300 dark:border-zinc-700 focus-within:border-zinc-900 dark:focus-within:border-white"
            }`}
          >
            <label
              htmlFor="checkout-name"
              className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-zinc-500"
            >
              Full Name <span className="text-rose-500">*</span>
            </label>
            <input
              id="checkout-name"
              name="name"
              type="text"
              autoComplete="name"
              value={values.name}
              onChange={(e) => onChange("name", e.target.value)}
              onBlur={() => onBlurField("name")}
              placeholder="e.g. Tanvir Rahman"
              className="h-11 w-full !bg-transparent !border-0 !ring-0 px-3 text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 focus:!outline-none"
            />
          </div>
          {touched.name && errors.name && (
            <p className="text-[11px] font-medium text-rose-600">{errors.name}</p>
          )}
        </div>

        {/* Phone (+880) */}
        <div className="space-y-1">
          <div
            className={`relative flex h-11 items-center rounded-[5px] border bg-white dark:bg-zinc-900 transition-colors ${
              touched.phone && errors.phone
                ? "border-rose-400 focus-within:border-rose-500"
                : "border-zinc-300 dark:border-zinc-700 focus-within:border-zinc-900 dark:focus-within:border-white"
            }`}
          >
            <label
              htmlFor="checkout-phone"
              className="absolute -top-2 left-2.5 z-10 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-zinc-500"
            >
              Mobile Number (Courier &amp; WhatsApp) <span className="text-rose-500">*</span>
            </label>
            <span className="px-3 text-xs font-bold text-zinc-500 border-r border-zinc-200 bg-zinc-50 h-full flex items-center rounded-l-[4px] dark:bg-zinc-800 dark:border-zinc-700">
              +880
            </span>
            <input
              id="checkout-phone"
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={values.phone}
              onChange={(e) => onChange("phone", e.target.value)}
              onBlur={() => onBlurField("phone")}
              placeholder="01711-000000"
              className="h-full flex-1 !bg-transparent !border-0 !ring-0 px-3 text-xs sm:text-sm focus:!outline-none tabular-nums"
            />
            {values.phone && isPhoneValid && (
              <CheckCircle2 className="mr-3 h-4 w-4 text-emerald-600 shrink-0" />
            )}
          </div>
          {touched.phone && errors.phone ? (
            <p className="text-[11px] font-medium text-rose-600">{errors.phone}</p>
          ) : (
            <p className="text-[11px] text-zinc-400">
              11-digit BD number for courier dispatch updates
            </p>
          )}
        </div>

        {/* Email */}
        <div className="space-y-1">
          <div
            className={`relative rounded-[5px] border bg-white dark:bg-zinc-900 transition-colors ${
              touched.email && errors.email
                ? "border-rose-400 focus-within:border-rose-500"
                : "border-zinc-300 dark:border-zinc-700 focus-within:border-zinc-900 dark:focus-within:border-white"
            }`}
          >
            <label
              htmlFor="checkout-email"
              className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-zinc-500"
            >
              Email Address (Invoice &amp; Tracking) <span className="text-rose-500">*</span>
            </label>
            <input
              id="checkout-email"
              name="email"
              type="email"
              autoComplete="email"
              value={values.email}
              onChange={(e) => onChange("email", e.target.value)}
              onBlur={() => onBlurField("email")}
              placeholder="you@example.com"
              className="h-11 w-full !bg-transparent !border-0 !ring-0 px-3 text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 focus:!outline-none"
            />
          </div>
          {touched.email && errors.email && (
            <p className="text-[11px] font-medium text-rose-600">{errors.email}</p>
          )}
        </div>

        {/* Optional Postal Code / Zip Code */}
        <div className="space-y-1">
          <div className="relative rounded-[5px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-zinc-900 dark:focus-within:border-white transition-colors">
            <label
              htmlFor="checkout-postal"
              className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-zinc-500"
            >
              Postal Code / Zip Code (Optional)
            </label>
            <input
              id="checkout-postal"
              name="postalCode"
              type="text"
              inputMode="numeric"
              autoComplete="postal-code"
              value={values.postalCode}
              onChange={(e) => onChange("postalCode", e.target.value)}
              placeholder="e.g. 1212"
              className="h-11 w-full !bg-transparent !border-0 !ring-0 px-3 text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 focus:!outline-none"
            />
          </div>
        </div>

        {/* District (Select or Type - All 64 Districts) */}
        <ComboboxInput
          id="checkout-district"
          label="District"
          required
          value={values.district}
          placeholder="Select or type district..."
          options={Object.keys(BD_DISTRICT_AREAS).map((d) => ({
            value: d,
            badge: `৳${getDistrictShippingFee(d, shippingConfig)}`,
          }))}
          onChange={(d) => {
            onChange("district", d);
            const knownAreas = BD_DISTRICT_AREAS[d];
            const nextArea =
              knownAreas && knownAreas.length > 0 && !knownAreas.includes(values.area)
                ? knownAreas[0]
                : values.area;
            if (knownAreas && knownAreas.length > 0 && !knownAreas.includes(values.area)) {
              onChange("area", nextArea);
            }
            const autoPostal = getBdPostalCode(d, nextArea);
            if (autoPostal) {
              onChange("postalCode", autoPostal);
            }
          }}
        />

        {/* Thana / Area (Select or Type) */}
        <ComboboxInput
          id="checkout-area"
          label="Thana / Upazila / Area"
          required
          value={values.area}
          placeholder="Select or type area..."
          options={areas.map((a) => ({ value: a }))}
          onChange={(a) => {
            onChange("area", a);
            const autoPostal = getBdPostalCode(values.district, a);
            if (autoPostal) {
              onChange("postalCode", autoPostal);
            }
          }}
        />

        {/* Street Address */}
        <div className="space-y-1 sm:col-span-2">
          <div
            className={`relative rounded-[5px] border bg-white dark:bg-zinc-900 transition-colors ${
              touched.street && errors.street
                ? "border-rose-400 focus-within:border-rose-500"
                : "border-zinc-300 dark:border-zinc-700 focus-within:border-zinc-900 dark:focus-within:border-white"
            }`}
          >
            <label
              htmlFor="checkout-street"
              className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-zinc-500"
            >
              Street Address (House, Road, Landmark) <span className="text-rose-500">*</span>
            </label>
            <input
              id="checkout-street"
              name="street"
              type="text"
              autoComplete="street-address"
              value={values.street}
              onChange={(e) => onChange("street", e.target.value)}
              onBlur={() => onBlurField("street")}
              placeholder="e.g. House 24, Road 11, Block F (Opposite Mosque)"
              className="h-11 w-full !bg-transparent !border-0 !ring-0 px-3 text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 focus:!outline-none"
            />
          </div>
          {touched.street && errors.street && (
            <p className="text-[11px] font-medium text-rose-600">{errors.street}</p>
          )}
          {isAuthenticated && values.street.trim().length > 3 && (
            !showSavePrompt ? (
              <button
                type="button"
                onClick={() => setShowSavePrompt(true)}
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-700 hover:underline dark:text-amber-400 pt-0.5"
              >
                <BookmarkPlus className="h-3 w-3" />
                Save this address to my account
              </button>
            ) : (
              <div className="mt-2 rounded-[5px] border border-zinc-200 bg-zinc-50/80 p-3 space-y-2.5 dark:border-zinc-800 dark:bg-zinc-800/40">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
                    Name this address
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {ADDRESS_LABEL_PRESETS.map((preset) => {
                      const active = addressLabel === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() =>
                            setAddressLabel(preset === "Other" ? "" : preset)
                          }
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                            active
                              ? "border-zinc-900 bg-zinc-900 text-white dark:border-amber-500 dark:bg-amber-500 dark:text-zinc-950"
                              : "border-zinc-300 bg-white text-zinc-600 hover:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                          }`}
                        >
                          {preset}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1 rounded-[5px] border border-zinc-300 bg-white dark:border-zinc-700 dark:bg-zinc-900 focus-within:border-zinc-900 dark:focus-within:border-white">
                    <label
                      htmlFor="save-address-label"
                      className="absolute -top-2 left-2.5 bg-white dark:bg-zinc-900 px-1 !text-[10px] font-semibold !text-zinc-500"
                    >
                      Address Name (e.g. Home, Office, Showroom)
                    </label>
                    <input
                      id="save-address-label"
                      type="text"
                      maxLength={40}
                      value={addressLabel}
                      onChange={(e) => setAddressLabel(e.target.value)}
                      placeholder="e.g. Home, Office, Factory"
                      className="h-9 w-full !bg-transparent !border-0 !ring-0 px-3 text-xs text-zinc-900 dark:text-zinc-100 focus:!outline-none"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={savingAddress}
                      onClick={handleSaveCurrentAddress}
                      className="inline-flex h-9 items-center gap-1.5 rounded-[5px] bg-zinc-900 px-3.5 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-60 dark:bg-amber-500 dark:text-zinc-950"
                    >
                      {savingAddress ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <BookmarkPlus className="h-3.5 w-3.5" />
                      )}
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowSavePrompt(false)}
                      className="h-9 rounded-[5px] border border-zinc-300 bg-white px-3 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            )
          )}
        </div>
      </div>

      {/* Special Instructions (Collapsed by default) */}
      <div>
        {!notesOpen ? (
          <button
            type="button"
            onClick={() => setNotesOpen(true)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 hover:underline dark:text-amber-400"
          >
            <Plus className="h-3.5 w-3.5" />
            Add delivery or packaging instructions
          </button>
        ) : (
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between text-xs">
              <label className="font-semibold text-zinc-700 dark:text-zinc-300">
                Special Delivery / Packaging Instructions
              </label>
              <span className="text-[11px] text-zinc-400 tabular-nums">
                {values.notes.length}/200
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_NOTES.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => {
                    const next = values.notes
                      ? `${values.notes.trim()}, ${chip}`
                      : chip;
                    onChange("notes", next.slice(0, 200));
                  }}
                  className="rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[11px] font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                >
                  + {chip}
                </button>
              ))}
            </div>
            <textarea
              rows={2}
              maxLength={200}
              value={values.notes}
              onChange={(e) => onChange("notes", e.target.value)}
              placeholder="Gate code, preferred delivery window, or gift wrapping note..."
              className="w-full rounded-xl border border-zinc-200 bg-white p-3 text-sm dark:border-zinc-700 dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-zinc-950/15"
            />
          </div>
        )}
      </div>

      {/* Delivery Method Card */}
      <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 space-y-3 dark:border-zinc-800 dark:bg-zinc-950/50">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-800 dark:text-zinc-200">
            <Truck className="h-4 w-4 text-amber-600" />
            <span>Delivery Method</span>
          </div>
          <span
            aria-live="polite"
            className="text-xs font-semibold text-emerald-700 dark:text-emerald-400"
          >
            Est. arrival: {etaText}
          </span>
        </div>

        {/* Free delivery progress bar */}
        {freeThreshold > 0 && (
          <div className="space-y-1.5">
            <div className="flex justify-between text-[11px] text-zinc-600 dark:text-zinc-400">
              {remainingForFree === 0 ? (
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                  Free standard delivery unlocked!
                </span>
              ) : (
                <span>
                  Add <strong>{formatBDT(remainingForFree)}</strong> more for free standard delivery
                </span>
              )}
              <span className="tabular-nums">{progressPct}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
              <div
                className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => onChangeDeliveryMethod("standard")}
            className={`rounded-xl border p-3 text-left text-xs transition-all ${
              deliveryMethod === "standard"
                ? "border-zinc-950 bg-white ring-1 ring-zinc-950 dark:border-white dark:bg-zinc-900"
                : "border-zinc-200 bg-white/70 dark:border-zinc-800 dark:bg-zinc-900/50"
            }`}
          >
            <div className="flex items-center justify-between font-bold text-zinc-900 dark:text-white">
              <span>{isDhaka ? "Inside Dhaka Standard" : "Nationwide Courier"}</span>
              <span className="tabular-nums">
                {freeThreshold > 0 && remainingForFree === 0 ? "Free" : formatBDT(baseFee)}
              </span>
            </div>
            <p className="text-[11px] text-zinc-500 mt-0.5">
              {isDhaka ? "24–48 hrs" : "2–3 business days"}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onChangeDeliveryMethod("express")}
            className={`rounded-xl border p-3 text-left text-xs transition-all ${
              deliveryMethod === "express"
                ? "border-zinc-950 bg-white ring-1 ring-zinc-950 dark:border-white dark:bg-zinc-900"
                : "border-zinc-200 bg-white/70 dark:border-zinc-800 dark:bg-zinc-900/50"
            }`}
          >
            <div className="flex items-center justify-between font-bold text-zinc-900 dark:text-white">
              <span>Priority Express</span>
              <span className="tabular-nums">{formatBDT(shippingConfig.expressFee)}</span>
            </div>
            <p className="text-[11px] text-zinc-500 mt-0.5">
              Same-day / Next-day priority dispatch
            </p>
          </button>
        </div>

        {orderType === "bulk" && (
          <div className="flex items-center gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] text-amber-900 dark:bg-amber-950/30 dark:border-amber-900/50 dark:text-amber-200">
            <Building2 className="h-3.5 w-3.5 shrink-0" />
            <span>
              B2B Bulk Dispatch: Commercial cartons ship via dedicated freight forwarding with packing list.
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
