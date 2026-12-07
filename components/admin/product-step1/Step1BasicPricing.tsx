"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Shirt,
  DollarSign,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Search,
  ChevronDown,
  Sparkles,
  Flame,
  User,
  Tag,
} from "lucide-react";
import { SectionCard } from "../product-step2/SectionCard";
import { LogoUploader } from "./LogoUploader";
import { CurrencyInput } from "./CurrencyInput";
import { DiscountInput } from "./DiscountInput";
import { PriceSummary } from "./PriceSummary";
import { TagInput } from "./TagInput";
import { ToggleCard } from "./ToggleCard";

interface Step1BasicPricingProps {
  productId?: string;
  formData: {
    title: string;
    styleId: string;
    brand: string;
    brandLogo: string;
    gender: string;
    category: string;
    subCategory: string;
    tags: string;
    isActive: boolean;
    isFeatured: boolean;
    isNewArrival: boolean;
    basePrice: string | number;
    salePrice: string | number;
    purchasePrice: string | number;
  };
  onFieldChange: (field: string, value: any) => void;
  onLogoFileUpload: (file: File) => void;
  isUploadingLogo: boolean;
  discountMode: "direct" | "percentage";
  discountPercentInput: string;
  onDiscountModeChange: (mode: "direct" | "percentage") => void;
  onDiscountPercentChange: (val: string) => void;
  subCategoryOptions: string[];
  fieldErrors: {
    title?: string;
    styleId?: string;
    brand?: string;
    basePrice?: string;
  };
  onBlurValidate: (field: "title" | "styleId" | "brand" | "basePrice") => void;
}

const GENDER_OPTIONS = [
  { value: "unisex", label: "Unisex" },
  { value: "men", label: "Men" },
  { value: "women", label: "Women" },
  { value: "kids", label: "Kids" },
];

const KEYWORD_SUGGESTIONS: Record<string, string[]> = {
  Pants: ["trousers", "chinos", "stretch cotton", "tailored", "slim fit"],
  Jeans: ["denim", "selvedge", "raw denim", "stretch", "casual"],
  Shirts: ["button-down", "oxford", "cotton shirt", "formal", "smart casual"],
  "T-Shirts": ["tee", "combed cotton", "crewneck", "everyday", "breathable"],
  Polos: ["pique polo", "collared", "knit", "smart casual", "cotton"],
  "Hoodies & Sweatshirts": ["fleece", "heavyweight", "pullover", "winter", "streetwear"],
  Jackets: ["outerwear", "lined", "zip-up", "layering", "all-weather"],
  Dresses: ["midi", "woven", "occasion", "evening", "fluid"],
};

export function Step1BasicPricing({
  productId,
  formData,
  onFieldChange,
  onLogoFileUpload,
  isUploadingLogo,
  discountMode,
  discountPercentInput,
  onDiscountModeChange,
  onDiscountPercentChange,
  subCategoryOptions,
  fieldErrors,
  onBlurValidate,
}: Step1BasicPricingProps) {
  const [styleStatus, setStyleStatus] = useState<"idle" | "checking" | "available" | "taken">("idle");
  const [typeDropdownOpen, setTypeDropdownOpen] = useState(false);
  const [typeSearch, setTypeSearch] = useState("");
  const [genderDropdownOpen, setGenderDropdownOpen] = useState(false);

  // Debounced Style ID uniqueness check
  useEffect(() => {
    const val = formData.styleId.trim();
    if (!val || val.length < 2) {
      setStyleStatus("idle");
      return;
    }

    setStyleStatus("checking");
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/products?search=${encodeURIComponent(val)}&limit=5`);
        if (!res.ok) {
          setStyleStatus("idle");
          return;
        }
        const data = await res.json();
        const conflict = (data.products || []).some(
          (p: any) =>
            p.styleId?.toLowerCase() === val.toLowerCase() &&
            (!productId || String(p._id) !== String(productId))
        );
        setStyleStatus(conflict ? "taken" : "available");
      } catch {
        setStyleStatus("idle");
      }
    }, 450);

    return () => clearTimeout(timer);
  }, [formData.styleId, productId]);

  const regenerateStyleId = () => {
    const base = (formData.title || formData.brand || "style")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 28);
    if (base) {
      onFieldChange("styleId", base);
    }
  };

  const filteredTypes = useMemo(() => {
    const q = typeSearch.trim().toLowerCase();
    return subCategoryOptions.filter((t) => t.toLowerCase().includes(q));
  }, [subCategoryOptions, typeSearch]);

  const baseNum = Number(formData.basePrice) || 0;
  const saleNum = formData.salePrice === "" ? null : Number(formData.salePrice);
  const purchaseNum = Number(formData.purchasePrice) || 0;

  const suggestedKeywords =
    KEYWORD_SUGGESTIONS[formData.subCategory] || [
      "apparel",
      "cotton",
      "essentials",
      "everyday",
      "wholesale",
    ];

  return (
    <div className="w-full space-y-5">
      <div className="space-y-5">
        {/* Card 1: Product Identity */}
          <SectionCard
            icon={<Shirt className="w-4 h-4" />}
            title="Product Identity"
            helperText="Brand logo, style classification, and searchable catalog metadata."
            badge={
              <span className="text-[11px] font-medium text-slate-400">
                Step 1 / 5
              </span>
            }
          >
            <div className="flex flex-col sm:flex-row gap-6 items-start">
              {/* Compact 160px Logo Uploader */}
              <LogoUploader
                logoUrl={formData.brandLogo}
                brandName={formData.brand}
                isUploading={isUploadingLogo}
                onFileUpload={onLogoFileUpload}
                onUrlChange={(url) => onFieldChange("brandLogo", url)}
              />

              {/* Right 2-Column Fields */}
              <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                {/* Product Title (full width) */}
                <div className="sm:col-span-2 space-y-1.5">
                  <div
                    className={`group relative rounded-[5px] border bg-white dark:bg-zinc-900 transition-colors ${
                      fieldErrors.title
                        ? "border-rose-500 ring-1 ring-rose-500/20"
                        : "border-slate-300/90 dark:border-zinc-700 focus-within:border-blue-600 dark:focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-600/20"
                    }`}
                  >
                    <label
                      htmlFor="step1-title"
                      className={`absolute -top-2 left-3 px-1 bg-white dark:bg-zinc-900 !text-[11px] font-medium leading-none z-10 ${
                        fieldErrors.title
                          ? "!text-rose-600 dark:!text-rose-400"
                          : "!text-slate-500 dark:!text-zinc-400 group-focus-within:!text-blue-600 dark:group-focus-within:!text-blue-400"
                      }`}
                    >
                      Product Title <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="step1-title"
                      type="text"
                      name="title"
                      value={formData.title}
                      onChange={(e) => onFieldChange("title", e.target.value)}
                      onBlur={() => onBlurValidate("title")}
                      placeholder="e.g. Tailored Stretch Cotton Chino Trousers"
                      className="!border-0 !bg-transparent !ring-0 !shadow-none w-full h-11 px-3.5 text-sm text-slate-900 dark:text-zinc-100 focus:outline-none"
                    />
                  </div>
                  {fieldErrors.title && (
                    <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                      {fieldErrors.title}
                    </p>
                  )}
                </div>

                {/* Style ID with Regenerate & Live Uniqueness Check */}
                <div className="space-y-1.5">
                  <div
                    className={`group relative rounded-[5px] border bg-white dark:bg-zinc-900 transition-colors ${
                      fieldErrors.styleId
                        ? "border-rose-500 ring-1 ring-rose-500/20"
                        : "border-slate-300/90 dark:border-zinc-700 focus-within:border-blue-600 dark:focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-600/20"
                    }`}
                  >
                    <label
                      htmlFor="step1-styleId"
                      className={`absolute -top-2 left-3 px-1 bg-white dark:bg-zinc-900 !text-[11px] font-medium leading-none z-10 ${
                        fieldErrors.styleId
                          ? "!text-rose-600 dark:!text-rose-400"
                          : "!text-slate-500 dark:!text-zinc-400 group-focus-within:!text-blue-600 dark:group-focus-within:!text-blue-400"
                      }`}
                    >
                      Style ID <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="step1-styleId"
                      type="text"
                      name="styleId"
                      value={formData.styleId}
                      onChange={(e) => onFieldChange("styleId", e.target.value)}
                      onBlur={() => onBlurValidate("styleId")}
                      placeholder="chino-trousers-01"
                      className="!border-0 !bg-transparent !ring-0 !shadow-none w-full h-11 pl-3.5 pr-28 text-sm text-slate-900 dark:text-zinc-100 focus:outline-none"
                    />
                    <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-2">
                      {styleStatus === "checking" && (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-400" />
                      )}
                      {styleStatus === "available" && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Available
                        </span>
                      )}
                      {styleStatus === "taken" && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-600 dark:text-amber-400">
                          <AlertCircle className="w-3.5 h-3.5" /> Used
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={regenerateStyleId}
                        title="Regenerate Style ID"
                        className="p-1 rounded text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  {fieldErrors.styleId && (
                    <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                      {fieldErrors.styleId}
                    </p>
                  )}
                </div>

                {/* Brand Name */}
                <div className="space-y-1.5">
                  <div
                    className={`group relative rounded-[5px] border bg-white dark:bg-zinc-900 transition-colors ${
                      fieldErrors.brand
                        ? "border-rose-500 ring-1 ring-rose-500/20"
                        : "border-slate-300/90 dark:border-zinc-700 focus-within:border-blue-600 dark:focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-600/20"
                    }`}
                  >
                    <label
                      htmlFor="step1-brand"
                      className={`absolute -top-2 left-3 px-1 bg-white dark:bg-zinc-900 !text-[11px] font-medium leading-none z-10 ${
                        fieldErrors.brand
                          ? "!text-rose-600 dark:!text-rose-400"
                          : "!text-slate-500 dark:!text-zinc-400 group-focus-within:!text-blue-600 dark:group-focus-within:!text-blue-400"
                      }`}
                    >
                      Brand Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="step1-brand"
                      type="text"
                      name="brand"
                      value={formData.brand}
                      onChange={(e) => onFieldChange("brand", e.target.value)}
                      onBlur={() => onBlurValidate("brand")}
                      placeholder="e.g. Origin Direct"
                      className="!border-0 !bg-transparent !ring-0 !shadow-none w-full h-11 px-3.5 text-sm text-slate-900 dark:text-zinc-100 focus:outline-none"
                    />
                  </div>
                  {fieldErrors.brand && (
                    <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                      {fieldErrors.brand}
                    </p>
                  )}
                </div>

                {/* Gender Combobox */}
                <div className="relative group">
                  <span
                    className={`pointer-events-none absolute -top-2 left-3 px-1 bg-white dark:bg-zinc-900 text-[11px] font-medium leading-none z-10 ${
                      genderDropdownOpen
                        ? "text-blue-600 dark:text-blue-400"
                        : "text-slate-500 dark:text-zinc-400"
                    }`}
                  >
                    Gender <span className="text-rose-500">*</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setGenderDropdownOpen((v) => !v);
                      setTypeDropdownOpen(false);
                    }}
                    className={`w-full h-11 px-3.5 rounded-[5px] border bg-white dark:bg-zinc-900 flex items-center justify-between text-sm text-slate-900 dark:text-zinc-100 transition-colors ${
                      genderDropdownOpen
                        ? "border-blue-600 ring-1 ring-blue-600/20"
                        : "border-slate-300/90 dark:border-zinc-700 hover:border-slate-400"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      <User className="w-4 h-4 text-slate-400" />
                      <span className="capitalize">{formData.gender || "Unisex"}</span>
                    </span>
                    <ChevronDown className="w-4 h-4 text-slate-400" />
                  </button>
                  {genderDropdownOpen && (
                    <div className="absolute left-0 right-0 top-full mt-1 z-30 rounded-xl bg-white dark:bg-zinc-900 border border-slate-300 dark:border-zinc-700 shadow-none py-1">
                      {GENDER_OPTIONS.map((g) => (
                        <button
                          key={g.value}
                          type="button"
                          onClick={() => {
                            onFieldChange("gender", g.value);
                            onFieldChange(
                              "category",
                              g.value === "kids" ? "kids" : g.value === "women" ? "women" : "men"
                            );
                            setGenderDropdownOpen(false);
                          }}
                          className={`w-full px-3.5 py-2 text-left text-sm flex items-center justify-between hover:bg-indigo-50 dark:hover:bg-zinc-800 ${
                            formData.gender === g.value
                              ? "text-indigo-600 font-semibold"
                              : "text-slate-700 dark:text-zinc-200"
                          }`}
                        >
                          <span>{g.label}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Product Type Searchable Combobox */}
                <div className="relative group">
                  <span
                    className={`pointer-events-none absolute -top-2 left-3 px-1 bg-white dark:bg-zinc-900 text-[11px] font-medium leading-none z-10 ${
                      typeDropdownOpen
                        ? "text-blue-600 dark:text-blue-400"
                        : "text-slate-500 dark:text-zinc-400"
                    }`}
                  >
                    Product Type <span className="text-rose-500">*</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setTypeDropdownOpen((v) => !v);
                      setGenderDropdownOpen(false);
                    }}
                    className={`w-full h-11 px-3.5 rounded-[5px] border bg-white dark:bg-zinc-900 flex items-center justify-between text-sm text-slate-900 dark:text-zinc-100 transition-colors ${
                      typeDropdownOpen
                        ? "border-blue-600 ring-1 ring-blue-600/20"
                        : "border-slate-300/90 dark:border-zinc-700 hover:border-slate-400"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 truncate">
                      <Tag className="w-4 h-4 text-slate-400 shrink-0" />
                      <span className="truncate">{formData.subCategory || "Select type"}</span>
                    </span>
                    <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>
                  {typeDropdownOpen && (
                    <div className="absolute left-0 right-0 top-full mt-1 z-30 rounded-xl bg-white dark:bg-zinc-900 border border-slate-300 dark:border-zinc-700 shadow-none p-2 space-y-1.5">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={typeSearch}
                          onChange={(e) => setTypeSearch(e.target.value)}
                          placeholder="Search type..."
                          className="w-full h-8 pl-8 pr-2.5 text-xs"
                          autoFocus
                        />
                      </div>
                      <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 dark:divide-zinc-800">
                        {filteredTypes.map((sub) => (
                          <button
                            key={sub}
                            type="button"
                            onClick={() => {
                              onFieldChange("subCategory", sub);
                              onFieldChange("productType", sub);
                              setTypeDropdownOpen(false);
                              setTypeSearch("");
                            }}
                            className={`w-full px-2.5 py-2 text-left text-xs rounded hover:bg-indigo-50 dark:hover:bg-zinc-800 ${
                              formData.subCategory === sub
                                ? "text-indigo-600 font-semibold"
                                : "text-slate-700 dark:text-zinc-200"
                            }`}
                          >
                            {sub}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Keywords Tag Input (full width) */}
                <div className="sm:col-span-2">
                  <TagInput
                    label="Keywords"
                    value={formData.tags}
                    onChange={(nextCsv) => onFieldChange("tags", nextCsv)}
                    suggestions={suggestedKeywords}
                  />
                </div>
              </div>
            </div>

            {/* Visibility & Storefront Placement Controls (subtitles shown on hover) */}
            <div className="mt-5 pt-4 border-t border-slate-200/80 dark:border-zinc-800 grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Catalog Status Toggle */}
              <div className="group relative p-3.5 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50/70 dark:bg-zinc-800/40 flex items-center justify-between gap-3 hover:border-indigo-300 transition-colors">
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                    Catalog Status
                  </div>
                  <div
                    className={`text-xs font-semibold mt-0.5 ${
                      formData.isActive
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-slate-500 dark:text-zinc-400"
                    }`}
                  >
                    {formData.isActive ? "Active" : "Draft"}
                  </div>
                </div>

                <span
                  role="tooltip"
                  className="pointer-events-none opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-150 absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-zinc-800 text-white text-[11px] font-medium whitespace-nowrap shadow-md z-30 border border-slate-700/60"
                >
                  Active products are visible on the storefront and available for purchase.
                </span>

                <button
                  type="button"
                  role="switch"
                  aria-checked={formData.isActive}
                  onClick={() => onFieldChange("isActive", !formData.isActive)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-150 ${
                    formData.isActive ? "bg-emerald-500" : "bg-slate-300 dark:bg-zinc-700"
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition duration-150 ${
                      formData.isActive ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              <ToggleCard
                icon={<Sparkles className="w-4 h-4" />}
                title="Featured"
                description="Highlight in the homepage Featured Capsule."
                checked={formData.isFeatured}
                onToggle={() => onFieldChange("isFeatured", !formData.isFeatured)}
                tooltipOnHover
              />

              <ToggleCard
                icon={<Flame className="w-4 h-4" />}
                title="New Arrival"
                description="Display a NEW badge and list in New Arrivals."
                checked={formData.isNewArrival}
                onToggle={() => onFieldChange("isNewArrival", !formData.isNewArrival)}
                tooltipOnHover
              />
            </div>
          </SectionCard>

          {/* Card 2: Pricing */}
          <SectionCard
            icon={<DollarSign className="w-4 h-4" />}
            iconBgClass="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400"
            title="Pricing"
            helperText="Set base retail MSRP, optional promotional discount, and unit cost."
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <CurrencyInput
                id="step1-basePrice"
                label="Base Retail MSRP (BDT)"
                required
                value={formData.basePrice}
                onChange={(val) => onFieldChange("basePrice", val)}
                onBlur={() => onBlurValidate("basePrice")}
                placeholder="780"
                error={
                  fieldErrors.basePrice ||
                  (purchaseNum > 0 && formData.basePrice !== "" && baseNum < purchaseNum
                    ? `Base Retail MSRP cannot be less than Cost Price (৳${purchaseNum})`
                    : undefined)
                }
              />

              <DiscountInput
                basePrice={baseNum}
                salePrice={formData.salePrice}
                discountMode={discountMode}
                discountPercentInput={discountPercentInput}
                onModeChange={onDiscountModeChange}
                onDirectPriceChange={(val) => onFieldChange("salePrice", val)}
                onPercentChange={onDiscountPercentChange}
              />

              <CurrencyInput
                id="step1-purchasePrice"
                label="Purchase / Cost Price (BDT)"
                value={formData.purchasePrice}
                onChange={(val) => onFieldChange("purchasePrice", val)}
                placeholder="400"
              />
            </div>

            <PriceSummary
              basePrice={baseNum}
              salePrice={saleNum}
              purchasePrice={purchaseNum}
            />
          </SectionCard>
      </div>
    </div>
  );
}
