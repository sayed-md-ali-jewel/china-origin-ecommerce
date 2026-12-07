"use client";

import React, { useEffect, useRef, useState } from "react";
import { Copy, Check, Pencil, AlertTriangle } from "lucide-react";

interface SkuCellProps {
  sku: string;
  isDuplicate: boolean;
  onChange: (nextSku: string) => void;
}

export function SkuCell({ sku, isDuplicate, onChange }: SkuCellProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(sku);
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraft(sku);
  }, [sku]);

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);

  const commit = () => {
    const cleaned = draft.trim().toUpperCase();
    if (cleaned && cleaned !== sku) {
      onChange(cleaned);
    } else {
      setDraft(sku);
    }
    setEditing(false);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(sku);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard fallback ignored
    }
  };

  if (editing) {
    return (
      <input
        ref={inputRef}
        type="text"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commit();
          } else if (e.key === "Escape") {
            setDraft(sku);
            setEditing(false);
          }
        }}
        aria-label="Edit SKU"
        className="h-8 w-40 rounded-lg border border-indigo-500 bg-white px-2 font-mono text-xs font-medium text-neutral-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:bg-zinc-900 dark:text-zinc-100"
      />
    );
  }

  return (
    <div className="group/sku inline-flex items-center gap-1.5">
      <span
        className={`font-mono text-xs font-medium ${
          isDuplicate
            ? "text-red-600 dark:text-red-400 underline decoration-wavy"
            : "text-neutral-700 dark:text-zinc-300"
        }`}
      >
        {sku}
      </span>

      {isDuplicate && (
        <span
          title="Duplicate SKU detected"
          className="inline-flex items-center gap-0.5 rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-semibold text-red-700 dark:bg-red-950/60 dark:text-red-300"
        >
          <AlertTriangle className="h-2.5 w-2.5" />
          Dup
        </span>
      )}

      <button
        type="button"
        onClick={handleCopy}
        title="Copy SKU"
        aria-label={`Copy SKU ${sku}`}
        className="rounded p-1 text-neutral-400 opacity-0 transition-opacity hover:bg-neutral-100 hover:text-neutral-700 group-hover/sku:opacity-100 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
      >
        {copied ? (
          <Check className="h-3 w-3 text-emerald-600" />
        ) : (
          <Copy className="h-3 w-3" />
        )}
      </button>

      <button
        type="button"
        onClick={() => setEditing(true)}
        title="Edit SKU"
        aria-label={`Edit SKU ${sku}`}
        className="rounded p-1 text-neutral-400 opacity-0 transition-opacity hover:bg-neutral-100 hover:text-indigo-600 group-hover/sku:opacity-100 dark:hover:bg-zinc-800 dark:hover:text-indigo-400"
      >
        <Pencil className="h-3 w-3" />
      </button>
    </div>
  );
}
