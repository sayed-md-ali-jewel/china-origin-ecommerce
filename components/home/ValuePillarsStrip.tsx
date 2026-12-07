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
      <div className="rounded-2xl border border-zinc-200/80 bg-white/95 backdrop-blur-md shadow-[0_12px_36px_-12px_rgba(0,0,0,0.08)] dark:border-zinc-800 dark:bg-zinc-900/95">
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
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-200/70 bg-amber-50/80 text-amber-700 transition-all duration-200 group-hover:scale-105 group-hover:bg-amber-600 group-hover:text-white group-hover:border-amber-600 dark:border-amber-900/50 dark:bg-amber-950/50 dark:text-amber-400">
                  <Icon className="h-5 w-5" />
                </div>

                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-950 dark:text-zinc-100 truncate">
                      {pillar.title}
                    </h4>
                    {pillar.badge && (
                      <span className="shrink-0 rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                        {pillar.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-1">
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
