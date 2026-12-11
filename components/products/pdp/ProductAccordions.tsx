"use client";

import React, { useState } from "react";
import { Check } from "lucide-react";
import { useSiteSettings } from "@/components/layout/StorefrontShell";
import { formatBDT } from "./formatBDT";

interface ProductAccordionsProps {
  description: string;
  fabricSpecs?: string;
  fitGuide?: string;
  bulletPoints?: string[];
}

export function ProductAccordions({
  description,
  fabricSpecs,
  fitGuide,
  bulletPoints = [],
}: ProductAccordionsProps) {
  const siteSettings = useSiteSettings();
  const showDeliveryExchange =
    siteSettings.productPage?.showDeliveryExchange !== false;
  const customDeliveryNote =
    siteSettings.productPage?.deliveryExchangeNote?.trim() || "";
  const insideDhakaFee = siteSettings.shipping?.insideDhakaFee ?? 60;
  const outsideDhakaFee = siteSettings.shipping?.outsideDhakaFee ?? 120;
  const freeThreshold = siteSettings.shipping?.freeShippingThreshold ?? 2500;

  const sections = [
    {
      key: "description",
      title: "Description",
      content: (
        <p className="text-[12.5px] leading-relaxed text-[var(--sf-subtitle)] dark:text-zinc-300 whitespace-pre-line">
          {description}
        </p>
      ),
    },
    {
      key: "fabric",
      title: "Fabric & Care",
      content: (
        <div className="space-y-1.5 text-[12.5px] text-[var(--sf-subtitle)] dark:text-zinc-300">
          <p>
            {fabricSpecs ||
              "98% Combed Organic Cotton, 2% Elastane. Breathable luxury weave."}
          </p>
          <p className="opacity-85">
            Machine wash cold inside out, gentle cycle. Do not bleach. Warm iron if
            needed.
          </p>
        </div>
      ),
    },
    {
      key: "fit",
      title: "Fit & Model",
      content: (
        <p className="text-[12.5px] leading-relaxed text-[var(--sf-subtitle)] dark:text-zinc-300">
          {fitGuide ||
            'Tailored modern silhouette. Model is 6\'1" wearing size 32 / M.'}
        </p>
      ),
    },
    ...(bulletPoints.filter(Boolean).length > 0
      ? [
          {
            key: "features",
            title: "Key Features",
            content: (
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-[12.5px] text-[var(--sf-subtitle)] dark:text-zinc-300">
                {bulletPoints.filter(Boolean).map((bp, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <Check className="h-3.5 w-3.5 text-[var(--sf-accent)] shrink-0 mt-0.5" />
                    <span>{bp}</span>
                  </li>
                ))}
              </ul>
            ),
          },
        ]
      : []),
    ...(showDeliveryExchange
      ? [
          {
            key: "delivery",
            title: "Delivery & Exchange",
            content: (
              <p className="text-[12.5px] leading-relaxed text-[var(--sf-subtitle)] dark:text-zinc-300">
                {customDeliveryNote ||
                  `Inside Dhaka delivery in 24–48 hours (${formatBDT(
                    insideDhakaFee
                  )}). Nationwide delivery in 2–3 business days (${formatBDT(
                    outsideDhakaFee
                  )}). ${
                    freeThreshold > 0
                      ? `Free shipping on orders above ${formatBDT(freeThreshold)}. `
                      : ""
                  }7-day hassle-free size exchange on unworn items with original tags.`}
              </p>
            ),
          },
        ]
      : []),
  ];

  const [activeKey, setActiveKey] = useState<string>("description");
  const currentSection =
    sections.find((s) => s.key === activeKey) || sections[0];

  return (
    <section className="w-full rounded-2xl border border-[var(--sf-border)] bg-[var(--sf-surface-bg)] dark:border-zinc-800 dark:bg-zinc-900 overflow-hidden">
      {/* Full-Width Horizontal Tabs Bar */}
      <div
        role="tablist"
        aria-label="Product details tabs"
        className="flex flex-wrap items-center gap-1 sm:gap-2 border-b border-[var(--sf-border)] dark:border-zinc-800 px-4 sm:px-6 pt-3 bg-[var(--sf-page-bg)]/60 dark:bg-zinc-950/40 overflow-x-auto"
      >
        {sections.map((sec) => {
          const isActive = currentSection?.key === sec.key;
          return (
            <button
              key={sec.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveKey(sec.key)}
              className={`relative px-3.5 py-2.5 text-[12.5px] font-bold uppercase tracking-wider whitespace-nowrap transition-colors ${
                isActive
                  ? "text-[var(--sf-accent)] dark:text-amber-400"
                  : "text-[var(--sf-subtitle)] hover:text-[var(--sf-title)] dark:text-zinc-400 dark:hover:text-zinc-100"
              }`}
            >
              <span>{sec.title}</span>
              {isActive && (
                <span className="absolute inset-x-2 bottom-0 h-[2px] rounded-full bg-[var(--sf-accent)] dark:bg-amber-400" />
              )}
            </button>
          );
        })}
      </div>

      {/* Active Tab Content */}
      <div className="p-5 sm:p-6">{currentSection?.content}</div>
    </section>
  );
}
