"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Layers,
  Image as ImageIcon,
  LayoutGrid,
  List,
  Search,
  Plus,
  AlertTriangle,
  Undo2,
  X,
  Package,
  Tag,
  XCircle,
} from "lucide-react";
import {
  IProductColor,
  IProductMedia,
  IProductSize,
  IProductVariant,
} from "@/types";
import { SectionCard } from "../product-step2/SectionCard";
import { BulkToolbar } from "./BulkToolbar";
import { VariantGrid } from "./VariantGrid";
import { VariantTable } from "./VariantTable";
import { MediaDropzone, UploadProgressItem } from "./MediaDropzone";
import { MediaCard } from "./MediaCard";
import { AddMediaModal } from "./AddMediaModal";

interface Step4VariantsMediaProps {
  colors: IProductColor[];
  sizes: IProductSize[];
  variants: IProductVariant[];
  setVariants: React.Dispatch<React.SetStateAction<IProductVariant[]>>;
  mediaList: IProductMedia[];
  setMediaList: React.Dispatch<React.SetStateAction<IProductMedia[]>>;
  formData: {
    title: string;
    styleId: string;
    basePrice: string | number;
    salePrice: string | number;
  };
  markDirty: () => void;
  validationError?: { section: "variants" | "media"; message: string } | null;
}

type UndoSnapshot =
  | { type: "variants"; label: string; prev: IProductVariant[] }
  | { type: "media"; label: string; prev: IProductMedia[] }
  | null;

export function Step4VariantsMedia({
  colors,
  sizes,
  variants,
  setVariants,
  mediaList,
  setMediaList,
  formData,
  markDirty,
  validationError,
}: Step4VariantsMediaProps) {
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [colorFilter, setColorFilter] = useState<string>("");
  const [sizeFilter, setSizeFilter] = useState<string>("");
  const [stockFilter, setStockFilter] = useState<"all" | "low" | "out">("all");
  const [skuQuery, setSkuQuery] = useState("");
  const [lowStockThreshold, setLowStockThreshold] = useState(10);
  const [selectedSkus, setSelectedSkus] = useState<Set<string>>(new Set());

  const [mediaColorTab, setMediaColorTab] = useState<string>("all");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploads, setUploads] = useState<UploadProgressItem[]>([]);
  const [dragMediaIdx, setDragMediaIdx] = useState<number | null>(null);

  const [undoSnapshot, setUndoSnapshot] = useState<UndoSnapshot>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const effectiveBasePrice = useMemo(() => {
    const sale = Number(formData.salePrice);
    const base = Number(formData.basePrice);
    if (!Number.isNaN(sale) && sale > 0) return sale;
    if (!Number.isNaN(base) && base > 0) return base;
    return 0;
  }, [formData.basePrice, formData.salePrice]);

  useEffect(() => {
    return () => {
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    };
  }, []);

  const pushUndo = (snapshot: UndoSnapshot) => {
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    setUndoSnapshot(snapshot);
    undoTimerRef.current = setTimeout(() => setUndoSnapshot(null), 5000);
  };

  const handleUndo = () => {
    if (!undoSnapshot) return;
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    if (undoSnapshot.type === "variants") {
      setVariants(undoSnapshot.prev);
    } else {
      setMediaList(undoSnapshot.prev);
    }
    markDirty();
    setUndoSnapshot(null);
  };

  // Duplicate SKU detection
  const duplicateSkus = useMemo(() => {
    const counts = new Map<string, number>();
    variants.forEach((v) => {
      const k = v.sku.trim().toUpperCase();
      if (k) counts.set(k, (counts.get(k) || 0) + 1);
    });
    return new Set(
      Array.from(counts.entries())
        .filter(([, count]) => count > 1)
        .map(([k]) => k)
    );
  }, [variants]);

  // Summary stats
  const summaryStats = useMemo(() => {
    const totalUnits = variants.reduce((sum, v) => sum + (v.stock || 0), 0);
    const outCount = variants.filter((v) => (v.stock || 0) <= 0).length;
    const lowCount = variants.filter(
      (v) => (v.stock || 0) > 0 && (v.stock || 0) < lowStockThreshold
    ).length;
    const avgPrice =
      variants.length > 0
        ? Math.round(
            variants.reduce((sum, v) => {
              const p =
                v.priceOverride !== null && v.priceOverride !== undefined
                  ? v.priceOverride
                  : effectiveBasePrice;
              return sum + p;
            }, 0) / variants.length
          )
        : effectiveBasePrice;
    return { totalUnits, outCount, lowCount, avgPrice };
  }, [variants, lowStockThreshold, effectiveBasePrice]);

  // Filtered variants
  const filteredVariants = useMemo(() => {
    return variants.filter((v) => {
      if (colorFilter) {
        const colorObj = colors.find((c) => (c._id || c.name) === colorFilter);
        const matchesColor =
          v.colorId === colorFilter ||
          (colorObj &&
            v.colorId.trim().toLowerCase() === colorObj.name.trim().toLowerCase());
        if (!matchesColor) return false;
      }
      if (sizeFilter && v.size.trim().toLowerCase() !== sizeFilter.toLowerCase()) {
        return false;
      }
      const stock = v.stock || 0;
      if (stockFilter === "out" && stock > 0) return false;
      if (stockFilter === "low" && (stock <= 0 || stock >= lowStockThreshold)) {
        return false;
      }
      if (skuQuery.trim()) {
        const q = skuQuery.trim().toLowerCase();
        if (
          !v.sku.toLowerCase().includes(q) &&
          !v.size.toLowerCase().includes(q) &&
          !v.colorId.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [variants, colors, colorFilter, sizeFilter, stockFilter, lowStockThreshold, skuQuery]);

  const activeColorName = useMemo(() => {
    if (!colorFilter) return "All SKUs";
    const found = colors.find((c) => (c._id || c.name) === colorFilter);
    return found?.name || "Filtered";
  }, [colorFilter, colors]);

  const targetSkusSet = useMemo(() => {
    if (selectedSkus.size > 0) return selectedSkus;
    return new Set(filteredVariants.map((v) => v.sku));
  }, [selectedSkus, filteredVariants]);

  const allFilteredSelected =
    filteredVariants.length > 0 &&
    filteredVariants.every((v) => selectedSkus.has(v.sku));

  const handleToggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedSkus((prev) => {
        const next = new Set(prev);
        filteredVariants.forEach((v) => next.delete(v.sku));
        return next;
      });
    } else {
      setSelectedSkus((prev) => {
        const next = new Set(prev);
        filteredVariants.forEach((v) => next.add(v.sku));
        return next;
      });
    }
  };

  const handleToggleSku = (sku: string) => {
    setSelectedSkus((prev) => {
      const next = new Set(prev);
      if (next.has(sku)) next.delete(sku);
      else next.add(sku);
      return next;
    });
  };

  const handleToggleColorGroup = (colorId: string) => {
    const colorObj = colors.find((c) => (c._id || c.name) === colorId);
    const groupSkus = filteredVariants
      .filter(
        (v) =>
          v.colorId === colorId ||
          (colorObj &&
            v.colorId.trim().toLowerCase() === colorObj.name.trim().toLowerCase())
      )
      .map((v) => v.sku);
    const allSelected = groupSkus.length > 0 && groupSkus.every((s) => selectedSkus.has(s));
    setSelectedSkus((prev) => {
      const next = new Set(prev);
      groupSkus.forEach((s) => (allSelected ? next.delete(s) : next.add(s)));
      return next;
    });
  };

  const handleSetColorGroupStock = (colorId: string, stock: number) => {
    const colorObj = colors.find((c) => (c._id || c.name) === colorId);
    const prevSnapshot = [...variants];
    let count = 0;
    setVariants((prev) =>
      prev.map((v) => {
        const matches =
          v.colorId === colorId ||
          (colorObj &&
            v.colorId.trim().toLowerCase() === colorObj.name.trim().toLowerCase());
        if (matches) {
          count += 1;
          return { ...v, stock: Math.max(0, stock) };
        }
        return v;
      })
    );
    markDirty();
    pushUndo({
      type: "variants",
      label: `Stock updated for ${count} ${colorObj?.name || ""} SKUs`,
      prev: prevSnapshot,
    });
  };

  const handleBulkSetStock = (stock: number) => {
    const prevSnapshot = [...variants];
    const count = targetSkusSet.size;
    setVariants((prev) =>
      prev.map((v) =>
        targetSkusSet.has(v.sku) ? { ...v, stock: Math.max(0, stock) } : v
      )
    );
    markDirty();
    pushUndo({
      type: "variants",
      label: `Stock updated for ${count} SKUs`,
      prev: prevSnapshot,
    });
  };

  const handleBulkAddStock = (delta: number) => {
    const prevSnapshot = [...variants];
    const count = targetSkusSet.size;
    setVariants((prev) =>
      prev.map((v) =>
        targetSkusSet.has(v.sku)
          ? { ...v, stock: Math.max(0, (v.stock || 0) + delta) }
          : v
      )
    );
    markDirty();
    pushUndo({
      type: "variants",
      label: `Adjusted stock for ${count} SKUs`,
      prev: prevSnapshot,
    });
  };

  const handleBulkApplyPrice = (price: number | null) => {
    const prevSnapshot = [...variants];
    const count = targetSkusSet.size;
    setVariants((prev) =>
      prev.map((v) =>
        targetSkusSet.has(v.sku) ? { ...v, priceOverride: price } : v
      )
    );
    markDirty();
    pushUndo({
      type: "variants",
      label:
        price === null
          ? `Reset price override for ${count} SKUs`
          : `Updated price for ${count} SKUs`,
      prev: prevSnapshot,
    });
  };

  const handleRegenerateSkus = () => {
    const prevSnapshot = [...variants];
    const prefix = (formData.styleId || "SKU")
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 8);

    setVariants((prev) =>
      prev.map((v) => {
        const colorObj = colors.find(
          (c) =>
            (c._id || c.name) === v.colorId ||
            c.name.trim().toLowerCase() === v.colorId.trim().toLowerCase()
        );
        const colorCode = (colorObj?.name || v.colorId)
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, "")
          .slice(0, 3);
        const sizeCode = v.size.toUpperCase().replace(/[^A-Z0-9]/g, "");
        return { ...v, sku: `${prefix}-${colorCode}-${sizeCode}` };
      })
    );
    setSelectedSkus(new Set());
    markDirty();
    pushUndo({
      type: "variants",
      label: "Regenerated SKU codes",
      prev: prevSnapshot,
    });
  };

  const handleUpdateVariant = (
    sku: string,
    field: keyof IProductVariant,
    value: any
  ) => {
    setVariants((prev) =>
      prev.map((v) => (v.sku === sku ? { ...v, [field]: value } : v))
    );
    markDirty();
  };

  // Media handlers
  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const fileArray = Array.from(files);
    setIsUploading(true);

    const progressItems: UploadProgressItem[] = fileArray.map((f, idx) => ({
      id: `${Date.now()}-${idx}`,
      name: f.name,
      progress: 20,
      done: false,
    }));
    setUploads(progressItems);

    const uploadedUrls: string[] = [];

    for (let i = 0; i < fileArray.length; i++) {
      const file = fileArray[i];
      const itemId = progressItems[i].id;
      let url = "";

      try {
        const body = new FormData();
        body.append("file", file);
        const res = await fetch("/api/upload", { method: "POST", body });
        if (res.ok) {
          const data = await res.json();
          if (data?.url) url = data.url;
        }
      } catch {
        // Fallback below
      }

      if (!url) {
        url = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = () =>
            resolve(typeof reader.result === "string" ? reader.result : "");
          reader.readAsDataURL(file);
        });
      }

      if (url) uploadedUrls.push(url);
      setUploads((prev) =>
        prev.map((u) => (u.id === itemId ? { ...u, progress: 100, done: true } : u))
      );
    }

    if (uploadedUrls.length > 0) {
      setMediaList((prev) => {
        const next = [...prev];
        uploadedUrls.forEach((url, idx) => {
          next.push({
            type: "image",
            url,
            provider: "upload",
            colorId:
              mediaColorTab !== "all" && mediaColorTab !== "unassigned"
                ? mediaColorTab
                : undefined,
            order: next.length,
            isCover: prev.length === 0 && idx === 0,
          });
        });
        return next;
      });
      markDirty();
    }

    setIsUploading(false);
    setTimeout(() => setUploads([]), 2000);
  };

  const handleAddModalMedia = (item: Omit<IProductMedia, "order" | "isCover">) => {
    setMediaList((prev) => [
      ...prev,
      {
        ...item,
        order: prev.length,
        isCover: prev.length === 0,
      },
    ]);
    markDirty();
  };

  const handleSetCover = (index: number) => {
    setMediaList((prev) =>
      prev.map((m, i) => ({ ...m, isCover: i === index }))
    );
    markDirty();
  };

  const handleUpdateMediaField = (
    index: number,
    field: keyof IProductMedia,
    value: any
  ) => {
    setMediaList((prev) =>
      prev.map((m, i) => (i === index ? { ...m, [field]: value } : m))
    );
    markDirty();
  };

  const handleRemoveMedia = (index: number) => {
    const prevSnapshot = [...mediaList];
    setMediaList((prev) => {
      const filtered = prev.filter((_, i) => i !== index);
      if (filtered.length > 0 && !filtered.some((m) => m.isCover)) {
        filtered[0] = { ...filtered[0], isCover: true };
      }
      return filtered.map((m, idx) => ({ ...m, order: idx }));
    });
    markDirty();
    pushUndo({
      type: "media",
      label: "Media item removed",
      prev: prevSnapshot,
    });
  };

  const handleMoveMediaKeyboard = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= mediaList.length) return;
    setMediaList((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next.map((m, idx) => ({ ...m, order: idx }));
    });
    markDirty();
  };

  const handleMediaDrop = (targetIdx: number) => {
    if (dragMediaIdx === null || dragMediaIdx === targetIdx) {
      setDragMediaIdx(null);
      return;
    }
    setMediaList((prev) => {
      const next = [...prev];
      const [moved] = next.splice(dragMediaIdx, 1);
      next.splice(targetIdx, 0, moved);
      return next.map((m, idx) => ({ ...m, order: idx }));
    });
    markDirty();
    setDragMediaIdx(null);
  };

  // Media duplicate URLs & missing color images
  const duplicateMediaUrls = useMemo(() => {
    const counts = new Map<string, number>();
    mediaList.forEach((m) => {
      const u = m.url?.trim();
      if (u) counts.set(u, (counts.get(u) || 0) + 1);
    });
    return new Set(
      Array.from(counts.entries())
        .filter(([, count]) => count > 1)
        .map(([u]) => u)
    );
  }, [mediaList]);

  const colorsWithoutMedia = useMemo(() => {
    return colors.filter((c) => {
      const cid = c._id || c.name;
      const hasGallery = mediaList.some(
        (m) => m.colorId === cid || m.colorId === c.name
      );
      const hasSwatch = Boolean(c.images?.[0]);
      return !hasGallery && !hasSwatch;
    });
  }, [colors, mediaList]);

  const displayedMedia = useMemo(() => {
    return mediaList
      .map((m, originalIndex) => ({ media: m, originalIndex }))
      .filter(({ media }) => {
        if (mediaColorTab === "all") return true;
        if (mediaColorTab === "unassigned") return !media.colorId;
        const colorObj = colors.find((c) => (c._id || c.name) === mediaColorTab);
        return (
          media.colorId === mediaColorTab ||
          (colorObj && media.colorId === colorObj.name)
        );
      });
  }, [mediaList, mediaColorTab, colors]);

  return (
    <div className="w-full">
      <div className="space-y-6">
          {/* 1. Variant Matrix & Stock */}
          <div id="step4-variants-section">
            <SectionCard
              icon={<Layers className="h-4 w-4 text-indigo-600" />}
              iconBgClass="bg-indigo-50"
              title="Variant Matrix & Stock"
              helperText="Edit stock inline, filter by color/size, or batch-update selected SKUs."
              badge={
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center rounded-full bg-neutral-100 px-2.5 py-0.5 text-[11px] font-semibold text-neutral-700 tabular-nums dark:bg-zinc-800 dark:text-zinc-200">
                    {variants.length} SKUs
                  </span>
                  <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 tabular-nums dark:bg-emerald-950/60 dark:text-emerald-300">
                    {summaryStats.totalUnits.toLocaleString()} Total Units
                  </span>
                  <span className="text-[11px] font-mono text-neutral-400 pl-1">
                    Step 4 / 5
                  </span>
                </div>
              }
              action={
                <div className="inline-flex rounded-[8px] border border-[#E8EAEF] bg-slate-100/80 p-0.5 dark:border-zinc-700 dark:bg-zinc-800">
                  <button
                    type="button"
                    onClick={() => setViewMode("grid")}
                    className={`inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                      viewMode === "grid"
                        ? "bg-white text-slate-900 dark:bg-zinc-900 dark:text-zinc-100"
                        : "text-slate-500 hover:text-slate-800 dark:text-zinc-400"
                    }`}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" />
                    Grid
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("list")}
                    className={`inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                      viewMode === "list"
                        ? "bg-white text-slate-900 dark:bg-zinc-900 dark:text-zinc-100"
                        : "text-slate-500 hover:text-slate-800 dark:text-zinc-400"
                    }`}
                  >
                    <List className="h-3.5 w-3.5" />
                    List
                  </button>
                </div>
              }
            >
              <div className="space-y-3">
                {validationError?.section === "variants" && (
                  <div className="flex items-center gap-2 rounded-[10px] border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>{validationError.message}</span>
                  </div>
                )}

                {/* Stats Strip: 5 Modern Flat Stat Tiles */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  <div className="rounded-[8px] border border-[#E8EAEF] bg-white px-3.5 py-2.5 flex items-center justify-between gap-2 dark:border-zinc-800 dark:bg-zinc-900">
                    <div>
                      <p className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                        SKUs
                      </p>
                      <p className="text-lg font-semibold tabular-nums text-slate-900 dark:text-zinc-100 mt-0.5 leading-tight">
                        {variants.length}
                      </p>
                    </div>
                    <span className="w-7 h-7 rounded-[6px] bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400 inline-flex items-center justify-center shrink-0">
                      <Layers className="w-3.5 h-3.5" />
                    </span>
                  </div>

                  <div className="rounded-[8px] border border-[#E8EAEF] bg-white px-3.5 py-2.5 flex items-center justify-between gap-2 dark:border-zinc-800 dark:bg-zinc-900">
                    <div>
                      <p className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                        Total units
                      </p>
                      <p className="text-lg font-semibold tabular-nums text-emerald-700 dark:text-emerald-400 mt-0.5 leading-tight">
                        {summaryStats.totalUnits.toLocaleString()}
                      </p>
                    </div>
                    <span className="w-7 h-7 rounded-[6px] bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400 inline-flex items-center justify-center shrink-0">
                      <Package className="w-3.5 h-3.5" />
                    </span>
                  </div>

                  <div className="rounded-[8px] border border-[#E8EAEF] bg-white px-3.5 py-2.5 flex items-center justify-between gap-2 dark:border-zinc-800 dark:bg-zinc-900">
                    <div>
                      <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                        <span>Low (&lt;{lowStockThreshold})</span>
                      </p>
                      <p className="text-lg font-semibold tabular-nums text-amber-600 dark:text-amber-400 mt-0.5 leading-tight">
                        {summaryStats.lowCount}
                      </p>
                    </div>
                    <span className="w-7 h-7 rounded-[6px] bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400 inline-flex items-center justify-center shrink-0">
                      <AlertTriangle className="w-3.5 h-3.5" />
                    </span>
                  </div>

                  <div className="rounded-[8px] border border-[#E8EAEF] bg-white px-3.5 py-2.5 flex items-center justify-between gap-2 dark:border-zinc-800 dark:bg-zinc-900">
                    <div>
                      <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
                        <span>Out of stock</span>
                      </p>
                      <p className="text-lg font-semibold tabular-nums text-rose-600 dark:text-rose-400 mt-0.5 leading-tight">
                        {summaryStats.outCount}
                      </p>
                    </div>
                    <span className="w-7 h-7 rounded-[6px] bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400 inline-flex items-center justify-center shrink-0">
                      <XCircle className="w-3.5 h-3.5" />
                    </span>
                  </div>

                  <div className="rounded-[8px] border border-[#E8EAEF] bg-white px-3.5 py-2.5 flex items-center justify-between gap-2 dark:border-zinc-800 dark:bg-zinc-900 col-span-2 sm:col-span-1">
                    <div>
                      <p className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                        Avg price
                      </p>
                      <p className="text-lg font-semibold tabular-nums text-slate-900 dark:text-zinc-100 mt-0.5 leading-tight">
                        ৳{summaryStats.avgPrice.toLocaleString()}
                      </p>
                    </div>
                    <span className="w-7 h-7 rounded-[6px] bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-400 inline-flex items-center justify-center shrink-0">
                      <Tag className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>

                {/* Filters & Search */}
                <div className="space-y-2.5">
                  {/* Top Control Row: Search SKU (Left, wider) + All/Low/Out & Low below (Right) */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    {/* Wider SKU Search on Left */}
                    <div className="relative flex-1 min-w-[220px] max-w-md">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={skuQuery}
                        onChange={(e) => setSkuQuery(e.target.value)}
                        placeholder="Search SKU..."
                        className="h-8 w-full rounded-[6px] border border-[#E8EAEF] bg-white pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                      />
                    </div>

                    {/* All / Low / Out + Low below on Right */}
                    <div className="flex flex-wrap items-center gap-2 ml-auto">
                      <div className="inline-flex h-8 items-center rounded-[6px] border border-[#E8EAEF] bg-slate-100/80 p-0.5 dark:border-zinc-700 dark:bg-zinc-800">
                        {(["all", "low", "out"] as const).map((status) => (
                          <button
                            key={status}
                            type="button"
                            onClick={() => setStockFilter(status)}
                            className={`h-7 rounded-[5px] px-2.5 text-[11px] font-medium capitalize transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                              stockFilter === status
                                ? "bg-white text-slate-900 dark:bg-zinc-900 dark:text-zinc-100"
                                : "text-slate-500 hover:text-slate-800 dark:text-zinc-400"
                            }`}
                          >
                            {status}
                          </button>
                        ))}
                      </div>

                      <span className="h-4 w-[0.5px] bg-[#E8EAEF] dark:bg-zinc-700 hidden sm:inline-block" />

                      <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                        <span>Low below</span>
                        <input
                          type="number"
                          min={1}
                          value={lowStockThreshold}
                          onChange={(e) =>
                            setLowStockThreshold(
                              Math.max(1, parseInt(e.target.value, 10) || 10)
                            )
                          }
                          className="h-8 w-[48px] rounded-[6px] border border-[#E8EAEF] bg-white px-1.5 text-center text-xs tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                        />
                      </label>
                    </div>
                  </div>

                  {/* Color Chips */}
                  {colors.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setColorFilter("")}
                        className={`h-7 rounded-[5px] border px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                          colorFilter === ""
                            ? "border-indigo-500 bg-indigo-50/80 text-indigo-700 dark:border-indigo-500 dark:bg-indigo-950/50 dark:text-indigo-300"
                            : "border-[#E8EAEF] bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                        }`}
                      >
                        All Colors ({variants.length})
                      </button>
                      {colors.map((c) => {
                        const cid = c._id || c.name;
                        const active = colorFilter === cid;
                        const count = variants.filter(
                          (v) =>
                            v.colorId === cid ||
                            v.colorId.trim().toLowerCase() === c.name.trim().toLowerCase()
                        ).length;
                        return (
                          <button
                            key={cid}
                            type="button"
                            onClick={() => setColorFilter(active ? "" : cid)}
                            className={`inline-flex h-7 items-center gap-1.5 rounded-[5px] border px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                              active
                                ? "border-indigo-500 bg-indigo-50/80 text-indigo-700 dark:border-indigo-500 dark:bg-indigo-950/50 dark:text-indigo-300"
                                : "border-[#E8EAEF] bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                            }`}
                          >
                            <span
                              className="h-2.5 w-2.5 rounded-[3px] shadow-[inset_0_0_0_1px_rgba(0,0,0,0.16)] shrink-0"
                              style={{ backgroundColor: c.hex || "#d4d4d8" }}
                            />
                            <span>{c.name}</span>
                            <span className="opacity-60 tabular-nums">{count}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Size Chips */}
                  {sizes.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSizeFilter("")}
                        className={`h-7 rounded-[5px] border px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                          sizeFilter === ""
                            ? "border-indigo-500 bg-indigo-50/80 text-indigo-700 dark:border-indigo-500 dark:bg-indigo-950/50 dark:text-indigo-300"
                            : "border-[#E8EAEF] bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                        }`}
                      >
                        All Sizes
                      </button>
                      {sizes.map((s) => (
                        <button
                          key={s.name}
                          type="button"
                          onClick={() =>
                            setSizeFilter(sizeFilter === s.name ? "" : s.name)
                          }
                          className={`h-7 rounded-[5px] border px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                            sizeFilter === s.name
                              ? "border-indigo-500 bg-indigo-50/80 text-indigo-700 dark:border-indigo-500 dark:bg-indigo-950/50 dark:text-indigo-300"
                              : "border-[#E8EAEF] bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                          }`}
                        >
                          {s.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Sticky Bulk Toolbar */}
                <BulkToolbar
                  selectedCount={selectedSkus.size}
                  scopedCount={filteredVariants.length}
                  scopeLabel={activeColorName}
                  allFilteredSelected={allFilteredSelected}
                  basePrice={effectiveBasePrice}
                  onToggleSelectAll={handleToggleSelectAll}
                  onClearSelection={() => setSelectedSkus(new Set())}
                  onSetStock={handleBulkSetStock}
                  onAddStock={handleBulkAddStock}
                  onApplyPrice={handleBulkApplyPrice}
                  onRegenerateSkus={handleRegenerateSkus}
                />

                {/* Grid or List View */}
                {viewMode === "grid" ? (
                  <VariantGrid
                    colors={colors}
                    sizes={sizes}
                    variants={filteredVariants}
                    basePrice={effectiveBasePrice}
                    selectedSkus={selectedSkus}
                    lowStockThreshold={lowStockThreshold}
                    onToggleColorGroup={handleToggleColorGroup}
                    onUpdateStock={(sku, next) =>
                      handleUpdateVariant(sku, "stock", next)
                    }
                  />
                ) : (
                  <VariantTable
                    colors={colors}
                    variants={filteredVariants}
                    basePrice={effectiveBasePrice}
                    selectedSkus={selectedSkus}
                    duplicateSkus={duplicateSkus}
                    lowStockThreshold={lowStockThreshold}
                    onToggleSku={handleToggleSku}
                    onToggleColorGroup={handleToggleColorGroup}
                    onSetColorGroupStock={handleSetColorGroupStock}
                    onUpdateVariant={handleUpdateVariant}
                  />
                )}
              </div>
            </SectionCard>
          </div>

          {/* 2. Product Images & Media */}
          <div id="step4-media-section">
            <SectionCard
              icon={<ImageIcon className="h-4 w-4 text-sky-600" />}
              iconBgClass="bg-sky-50"
              title={`Product Images & Media (${mediaList.length})`}
              helperText="Upload photos, assign them to colors, drag to reorder, and choose a Main Cover."
              action={
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 transition-colors dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add URL / Video
                </button>
              }
            >
              <div className="space-y-4">
                {validationError?.section === "media" && (
                  <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>{validationError.message}</span>
                  </div>
                )}

                {/* Slim Dropzone */}
                <MediaDropzone
                  isUploading={isUploading}
                  uploads={uploads}
                  onFilesSelected={handleFilesSelected}
                />

                {/* Group Media By Color Tabs + Warnings */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setMediaColorTab("all")}
                      className={`h-7 rounded-full border px-2.5 text-xs font-medium ${
                        mediaColorTab === "all"
                          ? "border-indigo-600 bg-indigo-600 text-white"
                          : "border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                      }`}
                    >
                      All ({mediaList.length})
                    </button>
                    {colors.map((c) => {
                      const cid = c._id || c.name;
                      const count = mediaList.filter(
                        (m) => m.colorId === cid || m.colorId === c.name
                      ).length;
                      return (
                        <button
                          key={cid}
                          type="button"
                          onClick={() => setMediaColorTab(cid)}
                          className={`inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium ${
                            mediaColorTab === cid
                              ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                              : "border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                          }`}
                        >
                          <span
                            className="h-2.5 w-2.5 rounded-full border border-black/15"
                            style={{ backgroundColor: c.hex || "#d4d4d8" }}
                          />
                          <span>{c.name}</span>
                          <span className="opacity-60">({count})</span>
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => setMediaColorTab("unassigned")}
                      className={`h-7 rounded-full border px-2.5 text-xs font-medium ${
                        mediaColorTab === "unassigned"
                          ? "border-indigo-600 bg-indigo-600 text-white"
                          : "border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                      }`}
                    >
                      Unassigned ({mediaList.filter((m) => !m.colorId).length})
                    </button>
                  </div>

                  {colorsWithoutMedia.length > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-medium text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300">
                      <AlertTriangle className="h-3 w-3" />
                      {colorsWithoutMedia.length} color
                      {colorsWithoutMedia.length === 1 ? "" : "s"} missing image
                    </span>
                  )}
                </div>

                {/* Media Grid */}
                {displayedMedia.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-neutral-200 py-10 text-center text-xs text-neutral-500 dark:border-zinc-800 dark:text-zinc-400">
                    No media items in this view. Drop images above or click &ldquo;Add URL / Video&rdquo;.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5">
                    {displayedMedia.map(({ media, originalIndex }) => (
                      <MediaCard
                        key={media._id || `${media.url}-${originalIndex}`}
                        media={media}
                        index={originalIndex}
                        colors={colors}
                        isDragging={dragMediaIdx === originalIndex}
                        isDuplicateUrl={duplicateMediaUrls.has(media.url?.trim())}
                        onSetCover={handleSetCover}
                        onUpdateField={handleUpdateMediaField}
                        onRemove={handleRemoveMedia}
                        onMoveKeyboard={handleMoveMediaKeyboard}
                        onDragStart={(i) => setDragMediaIdx(i)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={handleMediaDrop}
                      />
                    ))}
                  </div>
                )}
              </div>
            </SectionCard>
          </div>
      </div>

      {/* Add URL / Video Modal */}
      <AddMediaModal
        open={isAddModalOpen}
        colors={colors}
        onClose={() => setIsAddModalOpen(false)}
        onAdd={handleAddModalMedia}
      />

      {/* Undo Toast */}
      {undoSnapshot && (
        <div className="fixed bottom-20 right-6 z-50 flex items-center gap-3 rounded-xl border border-neutral-800 bg-neutral-900 px-4 py-2.5 text-xs font-medium text-white shadow-none">
          <span>{undoSnapshot.label}</span>
          <button
            type="button"
            onClick={handleUndo}
            className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2 py-1 text-xs font-semibold text-white hover:bg-white/25"
          >
            <Undo2 className="h-3 w-3" />
            Undo
          </button>
          <button
            type="button"
            onClick={() => setUndoSnapshot(null)}
            className="text-neutral-400 hover:text-white"
            aria-label="Dismiss"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
