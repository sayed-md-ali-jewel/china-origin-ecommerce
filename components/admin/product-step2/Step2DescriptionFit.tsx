"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  Sparkles,
  FileText,
  Scissors,
  Ruler,
  ListChecks,
  ChevronDown,
  ChevronUp,
  Wand2,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";
import { SectionCard } from "./SectionCard";
import { SuggestionChips } from "./SuggestionChips";
import { SizeGuideSelector, SavedSizeGuideItem } from "./SizeGuideSelector";
import { BulletListEditor } from "./BulletListEditor";
import { OverviewTemplatePicker } from "./OverviewTemplatePicker";

interface TypeSuggestions {
  overview: string;
  fabricChips: string[];
  fitChips: string[];
  bullets: string[];
}

interface Step2DescriptionFitProps {
  formData: {
    title: string;
    brand: string;
    subCategory: string;
    description: string;
    fabricSpecs: string;
    fitGuide: string;
    sizeGuide: string;
  };
  onFieldChange: (field: string, value: string) => void;
  bulletPoints: string[];
  onBulletsChange: (next: string[]) => void;
  savedSizeGuides: SavedSizeGuideItem[];
  customSizeGuide: { headers: string[]; rows: string[][] };
  onAddCustomColumn: () => void;
  onRemoveCustomColumn: (colIdx: number) => void;
  onUpdateCustomHeader: (colIdx: number, val: string) => void;
  onAddCustomRow: () => void;
  onRemoveCustomRow: (rowIdx: number) => void;
  onUpdateCustomCell: (rowIdx: number, colIdx: number, val: string) => void;
  typeSuggestions: TypeSuggestions;
  descriptionError?: string;
  onClearDescriptionError?: () => void;
}

export function Step2DescriptionFit({
  formData,
  onFieldChange,
  bulletPoints,
  onBulletsChange,
  savedSizeGuides,
  customSizeGuide,
  onAddCustomColumn,
  onRemoveCustomColumn,
  onUpdateCustomHeader,
  onAddCustomRow,
  onRemoveCustomRow,
  onUpdateCustomCell,
  typeSuggestions,
  descriptionError,
  onClearDescriptionError,
}: Step2DescriptionFitProps) {
  const [bannerCollapsed, setBannerCollapsed] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Auto-grow textarea height smoothly
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.max(100, el.scrollHeight)}px`;
  }, [formData.description]);

  const handleApplyAllWithUndo = () => {
    const prevSnapshot = {
      description: formData.description,
      fabricSpecs: formData.fabricSpecs,
      fitGuide: formData.fitGuide,
      bullets: [...bulletPoints],
    };

    onFieldChange("description", typeSuggestions.overview);
    onFieldChange("fabricSpecs", typeSuggestions.fabricChips[0] || "");
    onFieldChange("fitGuide", typeSuggestions.fitChips[0] || "");
    onBulletsChange(typeSuggestions.bullets);
    onClearDescriptionError?.();

    toast.success(`Applied ${formData.subCategory || "Apparel"} suggestions`, {
      action: {
        label: "Undo",
        onClick: () => {
          onFieldChange("description", prevSnapshot.description);
          onFieldChange("fabricSpecs", prevSnapshot.fabricSpecs);
          onFieldChange("fitGuide", prevSnapshot.fitGuide);
          onBulletsChange(prevSnapshot.bullets);
        },
      },
    });
  };

  const handleQuickTransformCopy = (mode: "improve" | "shorten" | "rewrite") => {
    const text = formData.description.trim();
    if (!text) {
      onFieldChange("description", typeSuggestions.overview);
      onClearDescriptionError?.();
      return;
    }

    if (mode === "shorten") {
      const firstSentence = text.split(/(?<=[.!?])\s+/)[0] || text.slice(0, 140);
      onFieldChange("description", firstSentence.trim());
    } else if (mode === "improve") {
      const polished = text.endsWith(".") ? text : `${text}.`;
      if (!polished.toLowerCase().includes("crafted")) {
        onFieldChange(
          "description",
          `${polished} Precision-finished for lasting comfort, structure, and everyday versatility.`
        );
      } else {
        onFieldChange("description", polished);
      }
    } else {
      onFieldChange("description", typeSuggestions.overview);
    }
    onClearDescriptionError?.();
  };

  return (
    <div className="w-full space-y-5">
      {/* Slim Collapsible Smart Suggestions Banner */}
      <div className="bg-indigo-50/80 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-800/50 rounded-xl px-4 py-3 transition-all">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-xs font-semibold text-indigo-950 dark:text-indigo-100 truncate">
                Smart Suggestions for {formData.subCategory || "Apparel"}
              </h3>
              {!bannerCollapsed && (
                <p className="text-[11px] text-indigo-700/80 dark:text-indigo-300 truncate">
                  One-click recommended copy, fabric specs, fit notes, and bullet points.
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleApplyAllWithUndo}
              className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-[5px] bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Apply All</span>
            </button>
            <button
              type="button"
              onClick={() => setBannerCollapsed((v) => !v)}
              aria-label={bannerCollapsed ? "Expand suggestions info" : "Collapse suggestions info"}
              className="p-1.5 rounded-[5px] text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/40 transition-colors"
            >
              {bannerCollapsed ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronUp className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Full-Width Form Cards */}
      <div className="space-y-5">
          {/* Card 1: Overview */}
          <SectionCard
            icon={<FileText className="w-4 h-4" />}
            title="Overview"
            helperText="Core marketing description displayed above the fold on the product page."
            badge={
              <span className="px-2 py-0.5 rounded-[4px] text-[10px] font-semibold bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400">
                Required
              </span>
            }
            action={
              <OverviewTemplatePicker
                subCategory={formData.subCategory}
                defaultOverview={typeSuggestions.overview}
                currentDescription={formData.description}
                onSelectOverview={(text) => {
                  onFieldChange("description", text);
                  onClearDescriptionError?.();
                }}
              />
            }
          >
            <div className="space-y-2.5 pt-1">
              <div
                className={`group relative rounded-[5px] border bg-white dark:bg-zinc-900 transition-colors ${
                  descriptionError
                    ? "border-rose-500 ring-1 ring-rose-500/20"
                    : "border-slate-300/90 dark:border-zinc-700 focus-within:border-blue-600 dark:focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-600/20"
                }`}
              >
                <label
                  htmlFor="step2-description"
                  className={`absolute -top-2 left-3 px-1 bg-white dark:bg-zinc-900 !text-[11px] font-medium leading-none z-10 ${
                    descriptionError
                      ? "!text-rose-600 dark:!text-rose-400"
                      : "!text-slate-500 dark:!text-zinc-400 group-focus-within:!text-blue-600 dark:group-focus-within:!text-blue-400"
                  }`}
                >
                  Garment Overview &amp; Marketing Copy <span className="text-rose-500">*</span>
                </label>

                <textarea
                  id="step2-description"
                  ref={textareaRef}
                  name="description"
                  rows={3}
                  value={formData.description}
                  onChange={(e) => {
                    onFieldChange("description", e.target.value);
                    if (e.target.value.trim()) onClearDescriptionError?.();
                  }}
                  placeholder="Describe fabric weight, material composition, wash finish, and silhouette..."
                  className="!border-0 !bg-transparent !ring-0 !shadow-none w-full p-3.5 pb-6 text-sm text-slate-900 dark:text-zinc-100 resize-none overflow-hidden focus:outline-none"
                />

                <span className="pointer-events-none absolute right-3 bottom-2 text-[11px] text-slate-400 tabular-nums">
                  {formData.description.length} chars
                </span>
              </div>

              {descriptionError && (
                <p className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{descriptionError}</span>
                </p>
              )}

              {/* Clear Copy Tools Bar */}
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-zinc-400 mr-1">
                  <Wand2 className="w-3 h-3 text-indigo-500" /> Copy Tools:
                </span>
                {[
                  {
                    id: "improve",
                    label: "Polish & Expand",
                    hint: "Add punctuation and a quality finishing sentence",
                  },
                  {
                    id: "shorten",
                    label: "Keep 1st Sentence",
                    hint: "Trim copy down to the first concise sentence",
                  },
                  {
                    id: "rewrite",
                    label: "Reset to Preset",
                    hint: "Replace with the recommended category overview",
                  },
                ].map((act) => (
                  <button
                    key={act.id}
                    type="button"
                    title={act.hint}
                    onClick={() => handleQuickTransformCopy(act.id as any)}
                    className="px-2.5 py-1 rounded-[5px] border border-slate-200 dark:border-zinc-700 bg-slate-50/80 dark:bg-zinc-800/70 hover:border-indigo-300 hover:bg-indigo-50/70 hover:text-indigo-700 dark:hover:bg-indigo-950/50 text-[11px] font-medium text-slate-600 dark:text-zinc-300 transition-colors"
                  >
                    {act.label}
                  </button>
                ))}
              </div>
            </div>
          </SectionCard>

          {/* Card 2: Fabric & Fit */}
          <SectionCard
            icon={<Scissors className="w-4 h-4" />}
            iconBgClass="bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400"
            title="Fabric & Fit"
            helperText="Yarn construction, fabric weight, and model sizing notes."
          >
            <div className="space-y-5 pt-1">
              <div className="space-y-2">
                <div className="group relative rounded-[5px] border border-slate-300/90 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 dark:focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-600/20 transition-colors">
                  <label
                    htmlFor="step2-fabric"
                    className="absolute -top-2 left-3 px-1 bg-white dark:bg-zinc-900 !text-[11px] font-medium !text-slate-500 dark:!text-zinc-400 group-focus-within:!text-blue-600 dark:group-focus-within:!text-blue-400 leading-none z-10"
                  >
                    Fabric Specs &amp; Yarn Construction
                  </label>
                  <input
                    id="step2-fabric"
                    type="text"
                    name="fabricSpecs"
                    value={formData.fabricSpecs}
                    onChange={(e) => onFieldChange("fabricSpecs", e.target.value)}
                    placeholder="e.g. 100% Ring Spun Combed Cotton • 180 GSM"
                    className="!border-0 !bg-transparent !ring-0 !shadow-none w-full h-11 px-3.5 text-sm text-slate-900 dark:text-zinc-100 focus:outline-none"
                  />
                </div>
                <SuggestionChips
                  chips={typeSuggestions.fabricChips}
                  currentValue={formData.fabricSpecs}
                  onApply={(val) => onFieldChange("fabricSpecs", val)}
                  label="Fabric presets:"
                />
              </div>

              <div className="space-y-2 pt-4 border-t border-slate-100 dark:border-zinc-800">
                <div className="group relative rounded-[5px] border border-slate-300/90 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 dark:focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-600/20 transition-colors">
                  <label
                    htmlFor="step2-fit"
                    className="absolute -top-2 left-3 px-1 bg-white dark:bg-zinc-900 !text-[11px] font-medium !text-slate-500 dark:!text-zinc-400 group-focus-within:!text-blue-600 dark:group-focus-within:!text-blue-400 leading-none z-10"
                  >
                    Fit Profile &amp; Model Sizing Notes
                  </label>
                  <input
                    id="step2-fit"
                    type="text"
                    name="fitGuide"
                    value={formData.fitGuide}
                    onChange={(e) => onFieldChange("fitGuide", e.target.value)}
                    placeholder="Regular tailored modern fit. Model is 6'1 wearing size M..."
                    className="!border-0 !bg-transparent !ring-0 !shadow-none w-full h-11 px-3.5 text-sm text-slate-900 dark:text-zinc-100 focus:outline-none"
                  />
                </div>
                <SuggestionChips
                  chips={typeSuggestions.fitChips}
                  currentValue={formData.fitGuide}
                  onApply={(val) => onFieldChange("fitGuide", val)}
                  label="Fit presets:"
                />
              </div>
            </div>
          </SectionCard>

          {/* Card 3: Size Guide */}
          <SectionCard
            icon={<Ruler className="w-4 h-4" />}
            iconBgClass="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400"
            title="Size Guide"
            helperText="Choose a saved measurement chart, build a custom table, or hide it."
            action={
              <Link
                href="/admin/size-guides"
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 hover:underline"
              >
                Manage Size Guides &rarr;
              </Link>
            }
          >
            <SizeGuideSelector
              savedSizeGuides={savedSizeGuides}
              selectedSlug={formData.sizeGuide}
              onSelect={(slug) => onFieldChange("sizeGuide", slug)}
              customSizeGuide={customSizeGuide}
              onAddColumn={onAddCustomColumn}
              onRemoveColumn={onRemoveCustomColumn}
              onUpdateHeader={onUpdateCustomHeader}
              onAddRow={onAddCustomRow}
              onRemoveRow={onRemoveCustomRow}
              onUpdateCell={onUpdateCustomCell}
            />
          </SectionCard>

          {/* Card 4: Key Features */}
          <SectionCard
            icon={<ListChecks className="w-4 h-4" />}
            iconBgClass="bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400"
            title="Key Features"
            helperText="Scannable highlight bullets shown on the storefront product page."
            badge={
              <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300">
                {bulletPoints.filter((b) => b.trim()).length} / 8
              </span>
            }
          >
            <BulletListEditor
              bullets={bulletPoints}
              onChange={onBulletsChange}
              suggestedBullets={typeSuggestions.bullets}
              maxPoints={8}
            />
          </SectionCard>
      </div>
    </div>
  );
}
