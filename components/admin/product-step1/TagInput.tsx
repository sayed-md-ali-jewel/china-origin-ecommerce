"use client";

import React, { useState } from "react";
import { X, Plus } from "lucide-react";

interface TagInputProps {
  value: string;
  onChange: (nextCsv: string) => void;
  suggestions?: string[];
  placeholder?: string;
  label?: string;
}

export function TagInput({
  value,
  onChange,
  suggestions = [],
  placeholder = "Keywords",
  label,
}: TagInputProps) {
  const [draft, setDraft] = useState("");

  const tags = value
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

  const commitTags = (next: string[]) => {
    const deduped = Array.from(new Set(next.map((t) => t.trim()).filter(Boolean)));
    onChange(deduped.join(", "));
  };

  const addTag = (raw: string) => {
    const clean = raw.replace(/,/g, "").trim();
    if (!clean) return;
    if (!tags.some((t) => t.toLowerCase() === clean.toLowerCase())) {
      commitTags([...tags, clean]);
    }
    setDraft("");
  };

  const removeTag = (idx: number) => {
    commitTags(tags.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-2">
      <div className="group relative min-h-[44px] px-3 py-1.5 rounded-[5px] border border-slate-300/90 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-blue-600 dark:focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-600/20 flex flex-wrap items-center gap-1.5 transition-colors">
        {label && (
          <span className="pointer-events-none absolute -top-2 left-3 px-1 bg-white dark:bg-zinc-900 text-[11px] font-medium text-slate-500 dark:text-zinc-400 group-focus-within:text-blue-600 dark:group-focus-within:text-blue-400 leading-none z-10">
            {label}
          </span>
        )}
        {tags.map((tag, idx) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-xs font-medium"
          >
            <span>{tag}</span>
            <button
              type="button"
              onClick={() => removeTag(idx)}
              className="text-indigo-500 hover:text-rose-600 transition-colors"
              aria-label={`Remove ${tag}`}
            >
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}
        <input
          type="text"
          value={draft}
          onChange={(e) => {
            const val = e.target.value;
            if (val.endsWith(",")) {
              addTag(val);
            } else {
              setDraft(val);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addTag(draft);
            } else if (e.key === "Backspace" && draft === "" && tags.length > 0) {
              removeTag(tags.length - 1);
            }
          }}
          onBlur={() => {
            if (draft.trim()) addTag(draft);
          }}
          placeholder={tags.length === 0 ? placeholder : "Add tag..."}
          className="!border-0 !bg-transparent !ring-0 !shadow-none flex-1 min-w-[130px] h-7 px-1 text-sm focus:outline-none"
        />
      </div>

      {suggestions.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-slate-400">Suggested:</span>
          {suggestions
            .filter((s) => !tags.some((t) => t.toLowerCase() === s.toLowerCase()))
            .slice(0, 6)
            .map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => addTag(s)}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] bg-slate-100 dark:bg-zinc-800 hover:bg-indigo-50 hover:text-indigo-700 text-slate-600 dark:text-zinc-300 transition-colors"
              >
                <Plus className="w-2.5 h-2.5" />
                <span>{s}</span>
              </button>
            ))}
        </div>
      )}
    </div>
  );
}
