"use client";

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Calendar, ChevronLeft, ChevronRight, X } from "lucide-react";

interface ModernDatePickerProps {
  value: string; // YYYY-MM-DD
  onChange: (next: string) => void;
  placeholder?: string;
  presetMode?: "future" | "past" | "both";
  className?: string;
  triggerClassName?: string;
  align?: "left" | "right";
  ariaLabel?: string;
}

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function addDays(base: Date, delta: number): string {
  const d = new Date(base);
  d.setDate(d.getDate() + delta);
  return toISODate(d);
}

function formatReadable(iso: string): string {
  if (!iso) return "";
  const parts = iso.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return iso;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function ModernDatePicker({
  value,
  onChange,
  placeholder = "Select date",
  presetMode = "both",
  className = "",
  triggerClassName = "",
  align = "left",
  ariaLabel,
}: ModernDatePickerProps) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    openUp: boolean;
  }>({ top: 0, left: 0, openUp: false });
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const updatePosition = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const width = 296;
    const estHeight = 360;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < estHeight && rect.top > estHeight;
    const left =
      align === "right"
        ? Math.max(8, rect.right - width)
        : Math.min(window.innerWidth - width - 8, Math.max(8, rect.left));
    setCoords({
      top: openUp ? rect.top - 6 : rect.bottom + 6,
      left,
      openUp,
    });
  };

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
  }, [open, align]);

  const today = useMemo(() => new Date(), []);
  const todayIso = toISODate(today);

  const initialCursor = useMemo(() => {
    if (value) {
      const [y, m] = value.split("-").map(Number);
      if (y && m) return new Date(y, m - 1, 1);
    }
    return new Date(today.getFullYear(), today.getMonth(), 1);
  }, [value, today]);

  const [cursorMonth, setCursorMonth] = useState<Date>(initialCursor);

  useEffect(() => {
    if (open) setCursorMonth(initialCursor);
  }, [open, initialCursor]);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        containerRef.current &&
        !containerRef.current.contains(target) &&
        (!popoverRef.current || !popoverRef.current.contains(target))
      ) {
        setOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onReposition = () => updatePosition();
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onEsc);
    window.addEventListener("scroll", onReposition, true);
    window.addEventListener("resize", onReposition);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onEsc);
      window.removeEventListener("scroll", onReposition, true);
      window.removeEventListener("resize", onReposition);
    };
  }, [open]);

  const calendarDays = useMemo(() => {
    const year = cursorMonth.getFullYear();
    const month = cursorMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    // Monday = 0 ... Sunday = 6
    const startOffset = (firstDay.getDay() + 6) % 7;
    const gridStart = new Date(year, month, 1 - startOffset);

    const cells: { iso: string; day: number; inMonth: boolean }[] = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(gridStart);
      d.setDate(gridStart.getDate() + i);
      cells.push({
        iso: toISODate(d),
        day: d.getDate(),
        inMonth: d.getMonth() === month,
      });
    }
    return cells;
  }, [cursorMonth]);

  const presets = useMemo(() => {
    if (presetMode === "future") {
      return [
        { label: "Today", iso: todayIso },
        { label: "After 7 days", iso: addDays(today, 7) },
        { label: "After 15 days", iso: addDays(today, 15) },
        { label: "After 30 days", iso: addDays(today, 30) },
      ];
    }
    if (presetMode === "past") {
      return [
        { label: "Today", iso: todayIso },
        { label: "7 days ago", iso: addDays(today, -7) },
        { label: "15 days ago", iso: addDays(today, -15) },
        { label: "30 days ago", iso: addDays(today, -30) },
      ];
    }
    return [
      { label: "Today", iso: todayIso },
      { label: "After 7 days", iso: addDays(today, 7) },
      { label: "After 15 days", iso: addDays(today, 15) },
      { label: "7 days ago", iso: addDays(today, -7) },
    ];
  }, [presetMode, today, todayIso]);

  return (
    <div ref={containerRef} className={`relative inline-block ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        aria-label={ariaLabel || placeholder}
        aria-expanded={open}
        onClick={() => setOpen((p) => !p)}
        className={`inline-flex items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-800 shadow-2xs transition-all hover:border-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900/15 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 ${triggerClassName}`}
      >
        <span className="flex items-center gap-2 truncate">
          <Calendar className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
          <span className={value ? "" : "text-zinc-400 font-normal"}>
            {value ? formatReadable(value) : placeholder}
          </span>
        </span>
        {value && (
          <span
            role="button"
            tabIndex={-1}
            onClick={(e) => {
              e.stopPropagation();
              onChange("");
            }}
            className="rounded p-0.5 text-zinc-400 hover:text-rose-600"
            title="Clear date"
          >
            <X className="h-3 w-3" />
          </span>
        )}
      </button>

      {open &&
        mounted &&
        createPortal(
          <div
            ref={popoverRef}
            style={{
              position: "fixed",
              top: coords.top,
              left: coords.left,
              transform: coords.openUp ? "translateY(-100%)" : undefined,
              zIndex: 120,
            }}
            className="w-[296px] rounded-[10px] border border-slate-200 bg-white p-3.5 shadow-xl dark:border-zinc-800 dark:bg-zinc-900 space-y-3"
          >
          {/* Quick Presets */}
          <div className="flex flex-wrap gap-1.5 pb-2.5 border-b border-zinc-100 dark:border-zinc-800">
            {presets.map((p) => {
              const active = value === p.iso;
              return (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    onChange(p.iso);
                    setOpen(false);
                  }}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    active
                      ? "border-zinc-950 bg-zinc-950 text-white dark:border-amber-500 dark:bg-amber-600"
                      : "border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-zinc-400 hover:bg-white dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          {/* Month Header */}
          <div className="flex items-center justify-between px-1">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() =>
                setCursorMonth(
                  new Date(cursorMonth.getFullYear(), cursorMonth.getMonth() - 1, 1)
                )
              }
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span className="text-xs font-bold text-zinc-900 dark:text-white">
              {cursorMonth.toLocaleDateString("en-US", {
                month: "long",
                year: "numeric",
              })}
            </span>
            <button
              type="button"
              aria-label="Next month"
              onClick={() =>
                setCursorMonth(
                  new Date(cursorMonth.getFullYear(), cursorMonth.getMonth() + 1, 1)
                )
              }
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Weekday Labels */}
          <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold uppercase tracking-wider text-zinc-400">
            {WEEKDAYS.map((d) => (
              <span key={d} className="py-1">
                {d}
              </span>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-1">
            {calendarDays.map((cell) => {
              const isSelected = value === cell.iso;
              const isToday = cell.iso === todayIso;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => {
                    onChange(cell.iso);
                    setOpen(false);
                  }}
                  className={`h-8 w-full rounded-lg text-xs font-medium tabular-nums transition-all ${
                    isSelected
                      ? "bg-zinc-950 text-white font-bold shadow-xs dark:bg-amber-600"
                      : isToday
                      ? "border border-amber-500 text-amber-700 font-bold hover:bg-amber-50 dark:text-amber-400"
                      : cell.inMonth
                      ? "text-zinc-800 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
                      : "text-zinc-300 hover:bg-zinc-50 dark:text-zinc-600 dark:hover:bg-zinc-800/50"
                  }`}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between pt-2 border-t border-zinc-100 dark:border-zinc-800 text-xs">
            <button
              type="button"
              onClick={() => {
                onChange("");
                setOpen(false);
              }}
              className="font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => {
                onChange(todayIso);
                setOpen(false);
              }}
              className="font-bold text-amber-700 hover:underline dark:text-amber-400"
            >
              Today
            </button>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
