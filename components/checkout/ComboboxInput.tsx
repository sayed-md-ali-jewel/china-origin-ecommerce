"use client";

import React, { useEffect, useRef, useState } from "react";
import { ChevronDown, Check } from "lucide-react";

interface ComboboxInputProps {
  id: string;
  label: string;
  required?: boolean;
  value: string;
  options: { value: string; label?: string; badge?: string }[];
  placeholder?: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  error?: string;
}

export function ComboboxInput({
  id,
  label,
  required = false,
  value,
  options,
  placeholder = "Select or type...",
  onChange,
  onBlur,
  error,
}: ComboboxInputProps) {
  const [open, setOpen] = useState(false);
  const [isFiltering, setIsFiltering] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setIsFiltering(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filtered = options.filter((opt) =>
    (opt.label || opt.value).toLowerCase().includes(value.trim().toLowerCase())
  );
  const displayOptions =
    isFiltering && value.trim() && filtered.length > 0 ? filtered : options;

  return (
    <div ref={containerRef} className="relative space-y-1">
      <div
        className={`relative rounded-[5px] border bg-white dark:bg-zinc-900 transition-colors ${
          error
            ? "border-rose-400 focus-within:border-rose-500"
            : "border-zinc-300 dark:border-zinc-700 focus-within:border-zinc-900 dark:focus-within:border-white"
        }`}
      >
        <label
          htmlFor={id}
          className="absolute -top-2 left-2.5 z-10 bg-white dark:bg-zinc-900 px-1 !text-[11px] font-semibold !text-zinc-500"
        >
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          value={value}
          onFocus={() => {
            setOpen(true);
            setIsFiltering(false);
          }}
          onChange={(e) => {
            setIsFiltering(true);
            onChange(e.target.value);
            if (!open) setOpen(true);
          }}
          onBlur={() => {
            setTimeout(() => {
              setIsFiltering(false);
              onBlur?.();
            }, 150);
          }}
          placeholder={placeholder}
          className="h-11 w-full !bg-transparent !border-0 !ring-0 pl-3 pr-9 text-xs sm:text-sm font-medium text-zinc-900 dark:text-zinc-100 focus:!outline-none"
        />
        <button
          type="button"
          tabIndex={-1}
          aria-label={`Toggle ${label} options`}
          onClick={() => {
            setIsFiltering(false);
            setOpen((p) => !p);
          }}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-[4px] p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
        >
          <ChevronDown
            className={`h-4 w-4 transition-transform duration-150 ${
              open ? "rotate-180" : ""
            }`}
          />
        </button>
      </div>

      {open && (
        <div className="absolute left-0 right-0 top-full z-40 mt-1.5 max-h-56 overflow-y-auto rounded-xl border border-zinc-200 bg-white p-1.5 shadow-xl dark:border-zinc-700 dark:bg-zinc-900">
          {displayOptions.map((opt) => {
            const isSelected =
              opt.value.toLowerCase() === value.trim().toLowerCase();
            return (
              <button
                key={opt.value}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition-colors ${
                  isSelected
                    ? "bg-zinc-950 text-white font-semibold dark:bg-amber-600"
                    : "text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
                }`}
              >
                <span className="flex items-center gap-2">
                  {isSelected && <Check className="h-3.5 w-3.5 shrink-0" />}
                  <span>{opt.label || opt.value}</span>
                </span>
                {opt.badge && (
                  <span
                    className={`text-[11px] tabular-nums ${
                      isSelected ? "text-white/80" : "text-zinc-400"
                    }`}
                  >
                    {opt.badge}
                  </span>
                )}
              </button>
            );
          })}

          {value.trim() &&
            !options.some(
              (o) => o.value.toLowerCase() === value.trim().toLowerCase()
            ) && (
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  setOpen(false);
                }}
                className="mt-1 flex w-full items-center gap-1.5 border-t border-zinc-100 px-3 py-2 text-left text-xs font-medium text-amber-700 hover:bg-amber-50/70 dark:border-zinc-800 dark:text-amber-400"
              >
                Use custom: &ldquo;{value.trim()}&rdquo;
              </button>
            )}
        </div>
      )}

      {error && <p className="text-[11px] font-medium text-rose-600">{error}</p>}
    </div>
  );
}
