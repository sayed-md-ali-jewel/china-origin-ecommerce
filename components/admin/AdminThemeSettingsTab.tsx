"use client";

import React from "react";
import { AdminCard } from "./ui/AdminUI";
import {
  DEFAULT_STOREFRONT_THEME,
  IStorefrontTheme,
  STOREFRONT_THEME_PRESETS,
} from "@/lib/themePresets";
import { Check, Palette, RotateCcw, Sparkles } from "lucide-react";

interface AdminThemeSettingsTabProps {
  theme?: IStorefrontTheme;
  onChange: (nextTheme: IStorefrontTheme) => void;
}

const COLOR_FIELDS: Array<{
  key: keyof Omit<IStorefrontTheme, "presetId">;
  label: string;
  group: "Surfaces" | "Typography & Hover" | "Buttons & Tabs";
}> = [
  { key: "pageBg", label: "Page Background", group: "Surfaces" },
  { key: "surfaceBg", label: "Card / Surface Background", group: "Surfaces" },
  { key: "headerBg", label: "Header Background", group: "Surfaces" },
  { key: "footerBg", label: "Footer Background", group: "Surfaces" },
  { key: "borderColor", label: "Card & Section Border", group: "Surfaces" },

  { key: "titleColor", label: "Title & Heading Color", group: "Typography & Hover" },
  { key: "subtitleColor", label: "Subtitle & Muted Text", group: "Typography & Hover" },
  { key: "accentColor", label: "Accent & Eyebrow Color", group: "Typography & Hover" },
  { key: "menuHoverColor", label: "Menu Hover & Underline", group: "Typography & Hover" },

  { key: "buttonBg", label: "Primary Button BG", group: "Buttons & Tabs" },
  { key: "buttonHoverBg", label: "Primary Button Hover", group: "Buttons & Tabs" },
  { key: "buttonText", label: "Primary Button Text", group: "Buttons & Tabs" },
  { key: "tabActiveBg", label: "Active Tab BG", group: "Buttons & Tabs" },
  { key: "tabActiveText", label: "Active Tab Text", group: "Buttons & Tabs" },
];

export default function AdminThemeSettingsTab({
  theme,
  onChange,
}: AdminThemeSettingsTabProps) {
  const current: IStorefrontTheme = {
    ...DEFAULT_STOREFRONT_THEME,
    ...(theme || {}),
  };

  const applyPreset = (presetTheme: IStorefrontTheme) => {
    onChange({ ...presetTheme });
  };

  const updateField = (
    key: keyof Omit<IStorefrontTheme, "presetId">,
    value: string
  ) => {
    onChange({
      ...current,
      presetId: "custom",
      [key]: value,
    });
  };

  const groups: Array<"Surfaces" | "Typography & Hover" | "Buttons & Tabs"> = [
    "Surfaces",
    "Typography & Hover",
    "Buttons & Tabs",
  ];

  return (
    <div className="space-y-4">
      {/* Presets Selector */}
      <AdminCard className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-zinc-800 pb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-100 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              Curated Storefront Theme Presets
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Choose a ready-made color palette or customize any color below. Click &ldquo;Save All Changes&rdquo; to publish.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300">
              Active:{" "}
              {current.presetId === "custom"
                ? "Custom Theme"
                : STOREFRONT_THEME_PRESETS.find((p) => p.id === current.presetId)?.name ||
                  current.presetId}
            </span>
            <button
              type="button"
              onClick={() => applyPreset(DEFAULT_STOREFRONT_THEME)}
              className="h-8 px-3 rounded-[5px] border border-slate-200 dark:border-zinc-700 text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800 inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Default
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {STOREFRONT_THEME_PRESETS.map((preset) => {
            const isSelected = current.presetId === preset.id;
            const t = preset.theme;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(t)}
                className={`text-left p-3.5 rounded-lg border transition-all flex flex-col justify-between gap-3 ${
                  isSelected
                    ? "border-indigo-600 ring-2 ring-indigo-600/20 bg-indigo-50/30 dark:bg-indigo-950/20"
                    : "border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-slate-400"
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-zinc-100">
                      {preset.name}
                    </span>
                    {isSelected && (
                      <span className="w-5 h-5 rounded-full bg-indigo-600 text-white inline-flex items-center justify-center shrink-0">
                        <Check className="w-3 h-3" />
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 leading-snug">
                    {preset.description}
                  </p>
                </div>

                {/* Color Swatch Strip */}
                <div className="flex items-center gap-1.5 pt-1">
                  {[
                    { color: t.pageBg, title: "Page BG" },
                    { color: t.titleColor, title: "Title" },
                    { color: t.accentColor, title: "Accent / Hover" },
                    { color: t.buttonBg, title: "Button" },
                    { color: t.footerBg, title: "Footer" },
                  ].map((sw, idx) => (
                    <span
                      key={idx}
                      title={sw.title}
                      style={{ backgroundColor: sw.color }}
                      className="w-5 h-5 rounded-full border border-black/15 shadow-2xs"
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </AdminCard>

      {/* Live Mini Preview + Custom Color Pickers */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Custom Color Controls (7 cols) */}
        <AdminCard className="lg:col-span-7 p-5 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-zinc-800 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-100 flex items-center gap-2">
                <Palette className="w-4 h-4 text-indigo-600" />
                Custom Color Controls
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Fine-tune any individual color. Editing any field switches mode to Custom.
              </p>
            </div>
          </div>

          <div className="space-y-5">
            {groups.map((group) => (
              <div key={group} className="space-y-2.5">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {group}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {COLOR_FIELDS.filter((f) => f.group === group).map((field) => {
                    const val = current[field.key] || "#000000";
                    return (
                      <div
                        key={field.key}
                        className="flex items-center justify-between gap-2.5 p-2 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950/40"
                      >
                        <label
                          htmlFor={`theme-${field.key}`}
                          className="text-xs font-medium text-slate-700 dark:text-zinc-300 truncate"
                        >
                          {field.label}
                        </label>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <input
                            id={`theme-${field.key}`}
                            type="color"
                            value={/^#[0-9A-Fa-f]{6}$/.test(val) ? val : "#000000"}
                            onChange={(e) => updateField(field.key, e.target.value)}
                            className="w-7 h-7 rounded cursor-pointer border border-slate-200 bg-transparent p-0"
                          />
                          <input
                            type="text"
                            value={val}
                            onChange={(e) => updateField(field.key, e.target.value)}
                            className="w-20 h-7 px-1.5 text-[11px] font-mono uppercase rounded border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-800 dark:text-zinc-200"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </AdminCard>

        {/* Live Storefront Mini Preview (5 cols) */}
        <AdminCard className="lg:col-span-5 p-5 space-y-3 lg:sticky lg:top-20">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Live Storefront Preview
          </h3>

          <div
            style={{
              backgroundColor: current.pageBg,
              borderColor: current.borderColor,
            }}
            className="rounded-xl border overflow-hidden shadow-sm"
          >
            {/* Preview Header */}
            <div
              style={{
                backgroundColor: current.headerBg,
                borderColor: current.borderColor,
              }}
              className="px-4 py-3 border-b flex items-center justify-between"
            >
              <span
                style={{ color: current.titleColor }}
                className="text-xs font-bold tracking-widest uppercase"
              >
                CHINA ORIGIN
              </span>
              <div className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-wider">
                <span
                  style={{
                    color: current.menuHoverColor,
                    borderBottom: `2px solid ${current.menuHoverColor}`,
                  }}
                  className="pb-0.5"
                >
                  Men
                </span>
                <span style={{ color: current.titleColor }}>Women</span>
                <span style={{ color: current.titleColor }}>Kids</span>
              </div>
            </div>

            {/* Preview Body */}
            <div className="p-4 space-y-4">
              {/* Section Heading */}
              <div
                style={{ borderColor: current.borderColor }}
                className="pb-2 border-b flex items-end justify-between"
              >
                <div>
                  <span
                    style={{ color: current.accentColor }}
                    className="text-[10px] font-bold uppercase tracking-widest block"
                  >
                    Handpicked Styles
                  </span>
                  <h4
                    style={{ color: current.titleColor }}
                    className="text-base font-bold"
                  >
                    Featured Capsule
                  </h4>
                </div>
                <span
                  style={{ color: current.subtitleColor }}
                  className="text-[11px]"
                >
                  View All &rarr;
                </span>
              </div>

              {/* Tabs */}
              <div className="flex items-center gap-1.5">
                <span
                  style={{
                    backgroundColor: current.tabActiveBg,
                    color: current.tabActiveText,
                    borderColor: current.tabActiveBg,
                  }}
                  className="px-3 py-1 rounded-full text-[11px] font-semibold border"
                >
                  All
                </span>
                {["Men", "Women"].map((t) => (
                  <span
                    key={t}
                    style={{
                      backgroundColor: current.surfaceBg,
                      color: current.subtitleColor,
                      borderColor: current.borderColor,
                    }}
                    className="px-3 py-1 rounded-full text-[11px] font-semibold border"
                  >
                    {t}
                  </span>
                ))}
              </div>

              {/* Product Card + Button */}
              <div
                style={{
                  backgroundColor: current.surfaceBg,
                  borderColor: current.borderColor,
                }}
                className="rounded-lg border p-3 flex items-center justify-between gap-3"
              >
                <div className="space-y-0.5">
                  <p
                    style={{ color: current.subtitleColor }}
                    className="text-[10px] font-bold uppercase tracking-wider"
                  >
                    Gildan
                  </p>
                  <p
                    style={{ color: current.titleColor }}
                    className="text-xs font-semibold"
                  >
                    Signature Cotton Tee
                  </p>
                  <p
                    style={{ color: current.accentColor }}
                    className="text-xs font-bold"
                  >
                    ৳70.00
                  </p>
                </div>

                <button
                  type="button"
                  style={{
                    backgroundColor: current.buttonBg,
                    color: current.buttonText,
                  }}
                  className="px-3.5 py-2 rounded-lg text-[11px] font-bold uppercase tracking-wider"
                >
                  Add to Bag
                </button>
              </div>
            </div>

            {/* Preview Footer */}
            <div
              style={{ backgroundColor: current.footerBg }}
              className="px-4 py-3 text-[11px] text-zinc-300 flex items-center justify-between"
            >
              <span className="font-semibold text-white">Footer Preview</span>
              <span style={{ color: current.accentColor }}>Links &amp; B2B</span>
            </div>
          </div>
        </AdminCard>
      </div>
    </div>
  );
}
