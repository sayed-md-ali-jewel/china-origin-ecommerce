"use client";

import React from "react";

interface SectionCardProps {
  icon: React.ReactNode;
  iconBgClass?: string;
  title: string;
  helperText?: string;
  badge?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function SectionCard({
  icon,
  iconBgClass = "bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400",
  title,
  helperText,
  badge,
  action,
  children,
  className = "",
}: SectionCardProps) {
  return (
    <section
      className={`bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-2xl shadow-sm transition-all duration-150 ${className}`}
    >
      <div className="px-5 py-4 border-b border-slate-100 dark:border-zinc-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${iconBgClass}`}
          >
            {icon}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-[15px] font-semibold text-slate-900 dark:text-zinc-50 leading-snug">
                {title}
              </h3>
              {badge}
            </div>
            {helperText && (
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
                {helperText}
              </p>
            )}
          </div>
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>

      <div className="p-5 space-y-4">{children}</div>
    </section>
  );
}
