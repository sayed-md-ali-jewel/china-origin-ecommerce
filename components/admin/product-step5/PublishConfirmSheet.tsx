"use client";

import React from "react";
import Link from "next/link";
import { CheckCircle2, ExternalLink, ArrowLeft, Loader2, X } from "lucide-react";

interface PublishConfirmSheetProps {
  open: boolean;
  isEdit: boolean;
  isSubmitting: boolean;
  isSuccess: boolean;
  productTitle: string;
  productSlug?: string;
  isActive: boolean;
  onToggleActive: (next: boolean) => void;
  changes: string[];
  onClose: () => void;
  onConfirmPublish: () => void;
}

export function PublishConfirmSheet({
  open,
  isEdit,
  isSubmitting,
  isSuccess,
  productTitle,
  productSlug,
  isActive,
  onToggleActive,
  changes,
  onClose,
  onConfirmPublish,
}: PublishConfirmSheetProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-none dark:border-zinc-800 dark:bg-zinc-900">
        {isSuccess ? (
          <div className="text-center space-y-4 py-2">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <div>
              <h3 className="text-base font-bold text-neutral-900 dark:text-zinc-100">
                {isEdit ? "Apparel Style Updated" : "Product Published"}
              </h3>
              <p className="mt-1 text-xs text-neutral-500 dark:text-zinc-400">
                {productTitle || "Your style"} is now saved as{" "}
                <strong>{isActive ? "Active" : "Draft"}</strong>.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-2">
              {productSlug && (
                <Link
                  href={`/products/${productSlug}`}
                  className="inline-flex h-10 w-full sm:w-auto items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  View on storefront
                </Link>
              )}
              <Link
                href="/admin/products"
                className="inline-flex h-10 w-full sm:w-auto items-center justify-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-4 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to products
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold text-neutral-900 dark:text-zinc-100">
                  {isEdit ? "Confirm Style Update" : "Confirm Publish"}
                </h3>
                <p className="text-xs text-neutral-500 dark:text-zinc-400">
                  Review final catalog visibility and session changes.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1 text-neutral-400 hover:bg-neutral-100 dark:hover:bg-zinc-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-neutral-200 bg-neutral-50/70 px-3.5 py-2.5 dark:border-zinc-800 dark:bg-zinc-800/40">
              <div>
                <p className="text-xs font-semibold text-neutral-900 dark:text-zinc-100">
                  Catalog Status
                </p>
                <p className="text-[11px] text-neutral-500">
                  {isActive ? "Visible to customers" : "Hidden draft"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onToggleActive(!isActive)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  isActive
                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                    : "bg-neutral-200 text-neutral-700 dark:bg-zinc-700 dark:text-zinc-200"
                }`}
              >
                {isActive ? "Active" : "Draft"}
              </button>
            </div>

            {changes.length > 0 && (
              <div className="max-h-36 overflow-y-auto rounded-xl border border-neutral-200 p-3 space-y-1 dark:border-zinc-800">
                <p className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">
                  Summary of Changes
                </p>
                {changes.map((c, idx) => (
                  <p key={idx} className="text-xs text-neutral-700 dark:text-zinc-300">
                    • {c}
                  </p>
                ))}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-neutral-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={onClose}
                className="h-10 rounded-xl border border-neutral-200 px-4 text-xs font-medium text-neutral-700 hover:bg-neutral-50 dark:border-zinc-700 dark:text-zinc-300"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={onConfirmPublish}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-emerald-600 px-5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {isEdit ? "Update Apparel Style" : "Publish Product"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
