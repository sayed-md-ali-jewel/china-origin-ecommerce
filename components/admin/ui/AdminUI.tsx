"use client";

import React from "react";
import { Loader2, X } from "lucide-react";

/* ========================================================================== */
/* 0. AdminPage (Standardized Page Container)                                 */
/* ========================================================================== */
export function AdminPage({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`px-4 sm:px-6 lg:px-8 py-6 max-w-[1500px] mx-auto space-y-6 ${className}`}
    >
      {children}
    </div>
  );
}

/* ========================================================================== */
/* 1. AdminPageHeader                                                         */
/* ========================================================================== */
interface AdminPageHeaderProps {
  title: string;
  description?: string;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
}

export function AdminPageHeader({
  title,
  description,
  badge,
  actions,
}: AdminPageHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200/90 dark:border-zinc-800">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-xl sm:text-2xl lg:text-[28px] font-bold tracking-tight text-[#111827] dark:text-zinc-50 leading-tight">
            {title}
          </h1>
          {badge}
        </div>
        {description && (
          <p className="text-[13px] font-normal text-slate-500 dark:text-zinc-400 mt-1 leading-relaxed">
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>
      )}
    </div>
  );
}

/* ========================================================================== */
/* 2. AdminCard                                                               */
/* ========================================================================== */
interface AdminCardProps {
  children: React.ReactNode;
  className?: string;
  padding?: "none" | "sm" | "md" | "lg";
  title?: string;
  description?: string;
  headerAction?: React.ReactNode;
}

export function AdminCard({
  children,
  className = "",
  padding = "md",
  title,
  description,
  headerAction,
}: AdminCardProps) {
  const padClass =
    padding === "none"
      ? ""
      : padding === "sm"
      ? "p-3.5"
      : padding === "lg"
      ? "p-5 sm:p-6"
      : "p-4 sm:p-5";

  return (
    <div
      className={`bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-xl shadow-none ${
        title ? "" : padClass
      } ${className}`}
    >
      {title && (
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-[15px] font-semibold text-slate-900 dark:text-zinc-50 truncate">
              {title}
            </h3>
            {description && (
              <p className="text-[12px] font-normal text-slate-500 dark:text-zinc-400 mt-0.5 truncate">
                {description}
              </p>
            )}
          </div>
          {headerAction && <div className="shrink-0">{headerAction}</div>}
        </div>
      )}
      {title ? <div className={padClass}>{children}</div> : children}
    </div>
  );
}

/* ========================================================================== */
/* 2b. AdminStatCard (Standardized KPI Metric Card)                           */
/* ========================================================================== */
export type StatTone = "indigo" | "emerald" | "amber" | "rose" | "sky" | "slate";

const STAT_ICON_TONES: Record<StatTone, string> = {
  indigo: "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400",
  emerald: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400",
  amber: "bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400",
  rose: "bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400",
  sky: "bg-sky-50 text-sky-600 dark:bg-sky-950/50 dark:text-sky-400",
  slate: "bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-300",
};

export function AdminStatCard({
  label,
  value,
  subtext,
  icon,
  tone = "indigo",
  className = "",
}: {
  label: string;
  value: React.ReactNode;
  subtext?: React.ReactNode;
  icon?: React.ReactNode;
  tone?: StatTone;
  className?: string;
}) {
  return (
    <div
      className={`bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-lg p-4 transition-colors hover:border-slate-300 dark:hover:border-zinc-700 ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400 truncate">
            {label}
          </p>
          <p className="text-xl font-bold text-slate-900 dark:text-zinc-50 mt-1 tabular-nums truncate">
            {value}
          </p>
          {subtext && (
            <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1 truncate">
              {subtext}
            </p>
          )}
        </div>
        {icon && (
          <div
            className={`w-9 h-9 rounded-[5px] flex items-center justify-center shrink-0 ${STAT_ICON_TONES[tone]}`}
          >
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}

/* ========================================================================== */
/* 3. AdminBadge                                                              */
/* ========================================================================== */
export type BadgeVariant =
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "indigo"
  | "neutral";

const BADGE_STYLES: Record<BadgeVariant, string> = {
  success:
    "bg-[#E8F7EE] text-[#15803D] dark:bg-emerald-950/50 dark:text-emerald-300",
  warning:
    "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300",
  danger:
    "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300",
  info: "bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300",
  indigo:
    "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300",
  neutral:
    "bg-slate-100 text-slate-700 dark:bg-zinc-800 dark:text-zinc-300",
};

const DOT_STYLES: Record<BadgeVariant, string> = {
  success: "bg-emerald-500",
  warning: "bg-amber-500",
  danger: "bg-rose-500",
  info: "bg-sky-500",
  indigo: "bg-indigo-500",
  neutral: "bg-slate-400",
};

export function AdminBadge({
  children,
  variant = "neutral",
  dot = false,
  className = "",
}: {
  children: React.ReactNode;
  variant?: BadgeVariant;
  dot?: boolean;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wide ${BADGE_STYLES[variant]} ${className}`}
    >
      {dot && <span className={`w-1.5 h-1.5 rounded-full ${DOT_STYLES[variant]}`} />}
      {children}
    </span>
  );
}

/* ========================================================================== */
/* 4. AdminButton & AdminIconButton                                           */
/* ========================================================================== */
export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "success"
  | "warning"
  | "danger"
  | "ghost";

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-indigo-600 hover:bg-indigo-700 text-white border border-indigo-600",
  secondary:
    "bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-200 border border-slate-200 dark:border-zinc-700",
  outline:
    "bg-transparent hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800",
  success:
    "bg-emerald-600 hover:bg-emerald-700 text-white border border-emerald-600",
  warning:
    "bg-amber-600 hover:bg-amber-700 text-white border border-amber-600",
  danger:
    "bg-rose-600 hover:bg-rose-700 text-white border border-rose-600",
  ghost:
    "bg-transparent hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-600 dark:text-zinc-300 border border-transparent",
};

interface AdminButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: "sm" | "md" | "lg";
  loading?: boolean;
}

export function AdminButton({
  children,
  variant = "primary",
  size = "md",
  loading = false,
  disabled,
  className = "",
  ...rest
}: AdminButtonProps) {
  const sizeClass =
    size === "sm"
      ? "h-8 px-2.5 text-[12px]"
      : size === "lg"
      ? "h-10 px-5 text-[14px]"
      : "h-9 px-3.5 text-[13px]";

  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed ${sizeClass} ${BUTTON_VARIANTS[variant]} ${className}`}
      {...rest}
    >
      {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
      {children}
    </button>
  );
}

const ICON_BTN_TONES: Record<"neutral" | "primary" | "danger" | "success" | "warning", string> = {
  neutral:
    "text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-slate-100 dark:hover:bg-zinc-800 border-slate-200 dark:border-zinc-700",
  primary:
    "text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 border-slate-200 dark:border-zinc-700",
  danger:
    "text-rose-600 hover:text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 border-slate-200 dark:border-zinc-700",
  success:
    "text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 border-slate-200 dark:border-zinc-700",
  warning:
    "text-amber-600 hover:text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40 border-slate-200 dark:border-zinc-700",
};

export function AdminIconButton({
  children,
  tone = "neutral",
  title,
  className = "",
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: "neutral" | "primary" | "danger" | "success" | "warning";
  title: string;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={rest["aria-label"] || title}
      className={`w-8 h-8 inline-flex items-center justify-center rounded-lg bg-transparent transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed ${ICON_BTN_TONES[tone]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

/* ========================================================================== */
/* 5. AdminField (Standardized Label, Helper & Error Wrapper)                 */
/* ========================================================================== */
export function AdminField({
  label,
  required,
  hint,
  error,
  children,
  className = "",
}: {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      <label className="block text-[13px] font-medium text-slate-700 dark:text-zinc-300">
        {label}
        {required && <span className="text-rose-500 ml-0.5">*</span>}
      </label>
      {children}
      {error ? (
        <p className="text-[12px] font-normal text-rose-600 dark:text-rose-400">
          {error}
        </p>
      ) : hint ? (
        <p className="text-[12px] font-normal text-slate-500 dark:text-zinc-400">{hint}</p>
      ) : null}
    </div>
  );
}

/* ========================================================================== */
/* 6. AdminTableWrapper                                                       */
/* ========================================================================== */
export function AdminTableWrapper({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-lg overflow-hidden ${className}`}
    >
      <div className="overflow-x-auto">{children}</div>
    </div>
  );
}

/* ========================================================================== */
/* 7. AdminModal                                                              */
/* ========================================================================== */
interface AdminModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: string;
}

export function AdminModal({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  maxWidth = "max-w-lg",
}: AdminModalProps) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/55 flex items-center justify-center p-2.5 sm:p-4">
      <div
        className={`bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl w-full ${maxWidth} max-h-[90vh] flex flex-col overflow-hidden`}
      >
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 dark:border-zinc-800 flex items-center justify-between shrink-0">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-zinc-50">
              {title}
            </h3>
            {subtitle && (
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            title="Close"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-zinc-100 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 sm:p-5 overflow-y-auto flex-1">{children}</div>
        {footer && (
          <div className="px-4 sm:px-5 py-3 border-t border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950/60 flex flex-wrap items-center justify-end gap-2 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

/* ========================================================================== */
/* 8. AdminTabs & AdminEmptyState                                             */
/* ========================================================================== */
export function AdminTabs<T extends string>({
  tabs,
  activeTab,
  onChange,
  className = "",
}: {
  tabs: { id: T; label: string; count?: number; icon?: React.ReactNode }[];
  activeTab: T;
  onChange: (id: T) => void;
  className?: string;
}) {
  return (
    <div
      className={`inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 ${className}`}
    >
      {tabs.map((tab) => {
        const active = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[12.5px] font-medium transition-colors ${
              active
                ? "bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-50 border border-slate-200/80 dark:border-zinc-700"
                : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 border border-transparent"
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
            {tab.count !== undefined && (
              <span
                className={`px-1.5 py-0.5 rounded text-[10px] font-semibold tabular-nums ${
                  active
                    ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                    : "bg-slate-200/80 text-slate-600 dark:bg-zinc-800 dark:text-zinc-400"
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function AdminEmptyState({
  icon,
  title,
  description,
  action,
  className = "",
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center py-12 px-6 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg ${className}`}
    >
      {icon && (
        <div className="w-11 h-11 rounded-lg bg-slate-100 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400 flex items-center justify-center mb-3">
          {icon}
        </div>
      )}
      <h3 className="text-sm font-semibold text-slate-900 dark:text-zinc-50">
        {title}
      </h3>
      {description && (
        <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1 max-w-sm">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
