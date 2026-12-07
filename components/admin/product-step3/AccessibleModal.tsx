"use client";

import React, { useEffect, useRef } from "react";
import { X } from "lucide-react";

interface AccessibleModalProps {
  open: boolean;
  titleId: string;
  title: React.ReactNode;
  headerLeft?: React.ReactNode;
  onRequestClose: () => void;
  returnFocusRef?: React.RefObject<HTMLElement | null>;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function AccessibleModal({
  open,
  titleId,
  title,
  headerLeft,
  onRequestClose,
  returnFocusRef,
  children,
  footer,
}: AccessibleModalProps) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const wasOpenRef = useRef(false);

  // Body scroll lock & return focus on close
  useEffect(() => {
    if (open) {
      wasOpenRef.current = true;
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";

      // Move initial focus inside modal
      const raf = requestAnimationFrame(() => {
        const panel = panelRef.current;
        if (!panel) return;
        const first = panel.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
        if (first) first.focus();
        else panel.focus();
      });

      return () => {
        cancelAnimationFrame(raf);
        document.body.style.overflow = prevOverflow;
      };
    } else if (wasOpenRef.current) {
      wasOpenRef.current = false;
      requestAnimationFrame(() => {
        returnFocusRef?.current?.focus();
      });
    }
  }, [open, returnFocusRef]);

  // Esc & Tab focus trap
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onRequestClose();
        return;
      }

      if (e.key === "Tab") {
        const panel = panelRef.current;
        if (!panel) return;
        const focusables = Array.from(
          panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        ).filter((el) => el.offsetParent !== null);
        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === first || !panel.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last || !panel.contains(document.activeElement)) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onRequestClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/45 flex items-end sm:items-center justify-center sm:p-4 motion-safe:transition-opacity motion-safe:duration-150 motion-reduce:transition-none"
      onClick={onRequestClose}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="w-full h-[100dvh] sm:h-auto sm:max-h-[90vh] sm:max-w-[640px] flex flex-col bg-white dark:bg-zinc-900 border border-[#E8EAEF] dark:border-zinc-800 rounded-t-2xl sm:rounded-[12px] shadow-xl overflow-hidden focus:outline-none motion-safe:transition-transform motion-safe:duration-150 motion-reduce:transition-none"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E8EAEF] dark:border-zinc-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {headerLeft}
            <h3
              id={titleId}
              className="text-sm font-semibold text-slate-900 dark:text-zinc-100 truncate"
            >
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onRequestClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-[8px] text-slate-500 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-slate-100 dark:hover:bg-zinc-800 inline-flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5">{children}</div>

        {/* Sticky Footer */}
        {footer && (
          <div className="px-5 py-3.5 border-t border-[#E8EAEF] dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/95 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
