"use client";

import React, { useState } from "react";
import { ChevronDown, Check } from "lucide-react";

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
  const [openKey, setOpenKey] = useState<string | null>("description");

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
          <p>{fabricSpecs || "98% Combed Organic Cotton, 2% Elastane. Breathable luxury weave."}</p>
          <p className="opacity-85">
            Machine wash cold inside out, gentle cycle. Do not bleach. Warm iron if needed.
          </p>
        </div>
      ),
    },
    {
      key: "fit",
      title: "Fit & Model",
      content: (
        <p className="text-[12.5px] leading-relaxed text-[var(--sf-subtitle)] dark:text-zinc-300">
          {fitGuide || "Tailored modern silhouette. Model is 6'1\" wearing size 32 / M."}
        </p>
      ),
    },
    ...(bulletPoints.filter(Boolean).length > 0
      ? [
          {
            key: "features",
            title: "Key Features",
            content: (
              <ul className="space-y-1.5 text-[12.5px] text-[var(--sf-subtitle)] dark:text-zinc-300">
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
    {
      key: "delivery",
      title: "Delivery & Exchange",
      content: (
        <p className="text-[12.5px] leading-relaxed text-[var(--sf-subtitle)] dark:text-zinc-300">
          Inside Dhaka delivery in 24–48 hours (৳60). Nationwide delivery in 2–3 business days (৳120).
          Free shipping on orders above ৳2,500. 7-day hassle-free size exchange on unworn items with original tags.
        </p>
      ),
    },
  ];

  return (
    <div className="divide-y divide-[var(--sf-border)] border-y border-[var(--sf-border)] dark:divide-zinc-800 dark:border-zinc-800">
      {sections.map((sec) => {
        const isOpen = openKey === sec.key;
        return (
          <div key={sec.key}>
            <button
              type="button"
              onClick={() => setOpenKey(isOpen ? null : sec.key)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between py-3.5 text-left text-[12.5px] font-bold uppercase tracking-wider text-[var(--sf-title)] dark:text-zinc-100 hover:text-[var(--sf-accent)] dark:hover:text-amber-400 transition-colors"
            >
              <span>{sec.title}</span>
              <ChevronDown
                className={`h-4 w-4 text-zinc-400 transition-transform duration-200 ${
                  isOpen ? "rotate-180" : ""
                }`}
              />
            </button>
            {isOpen && <div className="pb-4">{sec.content}</div>}
          </div>
        );
      })}
    </div>
  );
}
