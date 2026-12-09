"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Loader2 } from "lucide-react";

export function StorefrontContainer({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={`sf-container ${className}`}>{children}</div>;
}

export function StorefrontProductGrid({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-5 ${className}`}
    >
      {children}
    </div>
  );
}

export function StorefrontSectionHeader({
  eyebrow,
  title,
  editorial = false,
  actionLabel,
  actionHref,
}: {
  eyebrow?: string;
  title: string;
  editorial?: boolean;
  actionLabel?: string;
  actionHref?: string;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-3.5 border-b border-zinc-200 dark:border-zinc-800">
      <div>
        {eyebrow && (
          <span className="text-[11px] font-medium uppercase tracking-widest text-[var(--sf-accent)] dark:text-amber-400 block">
            {eyebrow}
          </span>
        )}
        <h2
          className={
            editorial
              ? "sf-editorial-heading text-[var(--sf-title)] dark:text-white mt-1"
              : "sf-section-heading text-[var(--sf-title)] dark:text-white mt-1"
          }
        >
          {title}
        </h2>
      </div>
      {actionLabel && actionHref && (
        <Link
          href={actionHref}
          className="sf-btn text-[var(--sf-subtitle)] dark:text-zinc-300 hover:text-[var(--sf-accent)] dark:hover:text-amber-400 inline-flex items-center gap-1.5 transition shrink-0"
        >
          <span>{actionLabel}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      )}
    </div>
  );
}

export function StorefrontButton({
  children,
  variant = "primary",
  size = "md",
  loading = false,
  disabled,
  className = "",
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "accent" | "outline" | "ghost";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
}) {
  const variants = {
    primary:
      "bg-[var(--sf-btn-bg)] hover:bg-[var(--sf-btn-hover)] dark:bg-white dark:hover:bg-zinc-200 text-[var(--sf-btn-text)] dark:text-zinc-950 border border-[var(--sf-btn-bg)] dark:border-white",
    secondary:
      "bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700",
    accent:
      "bg-amber-600 hover:bg-amber-500 text-white border border-amber-600",
    outline:
      "bg-transparent hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border border-zinc-300 dark:border-zinc-700",
    ghost:
      "bg-transparent hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300 border border-transparent",
  };
  const sizes = {
    sm: "h-8 px-3 text-[12px]",
    md: "h-10 px-4 text-[13px]",
    lg: "h-12 px-6 text-[13px]",
  };

  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${sizes[size]} ${variants[variant]} ${className}`}
      {...rest}
    >
      {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
      {children}
    </button>
  );
}

export function StorefrontBadge({
  children,
  tone = "neutral",
  className = "",
}: {
  children: React.ReactNode;
  tone?: "neutral" | "dark" | "danger" | "amber" | "success";
  className?: string;
}) {
  const tones = {
    neutral: "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300",
    dark: "bg-zinc-950 text-white",
    danger: "bg-rose-600 text-white",
    amber: "bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60",
    success: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300",
  };

  return (
    <span
      className={`sf-badge inline-flex items-center gap-1 px-2 py-0.5 rounded ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function StorefrontEmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="py-14 px-6 text-center border border-dashed border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50/50 dark:bg-zinc-900/40 space-y-3">
      {icon && <div className="flex justify-center text-zinc-400">{icon}</div>}
      <h3 className="sf-card-heading text-zinc-900 dark:text-zinc-100">{title}</h3>
      {description && (
        <p className="sf-body text-zinc-500 dark:text-zinc-400 max-w-md mx-auto">
          {description}
        </p>
      )}
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}
