"use client";

import React from "react";

interface CurrencyInputProps {
  id?: string;
  label: string;
  value: string | number;
  onChange: (val: string) => void;
  onBlur?: () => void;
  required?: boolean;
  placeholder?: string;
  hint?: string;
  error?: string;
}

export function CurrencyInput({
  id,
  label,
  value,
  onChange,
  onBlur,
  required,
  placeholder = "0",
  hint,
  error,
}: CurrencyInputProps) {
  return (
    <div className="space-y-1.5">
      <div
        className={`group relative rounded-[5px] border bg-white dark:bg-zinc-900 transition-colors ${
          error
            ? "border-rose-500 ring-1 ring-rose-500/20"
            : "border-slate-300/90 dark:border-zinc-700 focus-within:border-blue-600 dark:focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-600/20"
        }`}
      >
        <label
          htmlFor={id}
          className={`absolute -top-2 left-3 px-1 bg-white dark:bg-zinc-900 !text-[11px] font-medium leading-none z-10 ${
            error
              ? "!text-rose-600 dark:!text-rose-400"
              : "!text-slate-500 dark:!text-zinc-400 group-focus-within:!text-blue-600 dark:group-focus-within:!text-blue-400"
          }`}
        >
          {label}
          {required && <span className="text-rose-500 ml-0.5">*</span>}
        </label>
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-500 dark:text-zinc-400 pointer-events-none select-none">
          ৳
        </span>
        <input
          id={id}
          type="number"
          inputMode="decimal"
          min={0}
          step="any"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          placeholder={placeholder}
          className="!border-0 !bg-transparent !ring-0 !shadow-none w-full h-11 pl-8 pr-3 text-sm font-medium text-slate-900 dark:text-zinc-100 focus:outline-none"
        />
      </div>
      {error ? (
        <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>
      ) : hint ? (
        <p className="text-[11px] text-slate-400 dark:text-zinc-500">{hint}</p>
      ) : null}
    </div>
  );
}
