"use client";

import React from "react";
import {
  Banknote,
  RotateCcw,
  Truck,
  ShieldCheck,
  Award,
  Sparkles,
} from "lucide-react";
import { IHomePillar } from "@/lib/siteSettingsDefaults";
import { StorefrontContainer } from "@/components/ui/StorefrontUI";

const ICON_MAP = {
  banknote: Banknote,
  refresh: RotateCcw,
  truck: Truck,
  shield: ShieldCheck,
  award: Award,
  sparkles: Sparkles,
};

export function ValuePillarsStrip({ pillars }: { pillars: IHomePillar[] }) {
  const active = (pillars || []).filter((p) => p.enabled !== false);
  if (active.length === 0) return null;

  return (
    <StorefrontContainer className="-mt-8 sm:-mt-10 relative z-20">
      <div className="rounded-2xl border border-[var(--sf-border)] bg-[var(--sf-surface-bg)]/95 backdrop-blur-md shadow-[0_12px_36px_-12px_rgba(0,0,0,0.08)] dark:border-zinc-800 dark:bg-zinc-900/95">
        <div
          className={`grid grid-cols-1 sm:grid-cols-2 ${
            active.length <= 3 ? "lg:grid-cols-3" : "lg:grid-cols-4"
          } divide-y sm:divide-y-0 sm:divide-x divide-zinc-100 dark:divide-zinc-800/80`}
        >
          {active.map((pillar) => {
            const Icon = ICON_MAP[pillar.icon] || ShieldCheck;
            return (
              <div
                key={pillar.id}
                className="group flex items-center gap-4 px-5 py-4 sm:px-6 sm:py-5 transition-colors hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40 first:rounded-t-2xl sm:first:rounded-l-2xl sm:first:rounded-tr-none last:rounded-b-2xl sm:last:rounded-r-2xl sm:last:rounded-bl-none"
              >
                <div
                  style={{
                    borderColor: "color-mix(in srgb, var(--sf-accent) 28%, transparent)",
                    backgroundColor: "color-mix(in srgb, var(--sf-accent) 10%, transparent)",
                    color: "var(--sf-accent)",
                  }}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-all duration-200 group-hover:scale-105 group-hover:!bg-[var(--sf-accent)] group-hover:!text-white group-hover:!border-[var(--sf-accent)]"
                >
                  <Icon className="h-5 w-5" />
                </div>

                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--sf-title)] dark:text-zinc-100 truncate">
                      {pillar.title}
                    </h4>
                    {pillar.badge && (
                      <span className="shrink-0 rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                        {pillar.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[var(--sf-subtitle)] dark:text-zinc-400 line-clamp-1">
                    {pillar.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </StorefrontContainer>
  );
}
